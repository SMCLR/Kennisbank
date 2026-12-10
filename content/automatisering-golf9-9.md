---
id: auto-m365-graph-app-only-certificaat
title: Unattended Microsoft Graph-scripts met App Registration en certificaat
category: automatisering
subcategory: Cloud en provisioning
description: Microsoft Graph PowerShell-scripts zonder gebruikersinteractie veilig uitvoeren via een Entra ID App Registration en X.509-certificaatauthenticatie.
kind: procedure
platform: PowerShell 7 / Microsoft Entra ID
difficulty: gemiddeld
tech: [PowerShell, Microsoft Graph, Microsoft Entra ID]
tags: [Microsoft Graph, App Registration, certificaat, unattended, PowerShell, Entra ID, Connect-MgGraph, Client Credentials, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-graph-api-automatisering-basis, auto-m365-intune-graph-compliance-rapport, auto-azure-automation-runbooks-managed-id, powershell-credentialmanager-secretmanagement-vault]
status: practice
errorcodes: []
source: Microsoft Learn Microsoft Graph PowerShell SDK | https://learn.microsoft.com/en-us/powershell/microsoftgraph/app-only | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor nachtelijke rapportages, gebruikersbeheer en geplande taken kun je niet interactief inloggen met MFA. Door een Microsoft Entra ID App Registration te koppelen aan een zelfondertekend of intern PKI-certificaat draai je Microsoft Graph PowerShell-scripts volledig unattended met app-only rechten, zonder kwetsbare client secrets in platte tekst.

## Kernonderdelen en opties

| Onderdeel | Functie | Aandachtspunt |
| --- | --- | --- |
| `New-SelfSignedCertificate` | Genereert een lokaal X.509-certificaat met privésleutel | Bewaar in `Cert:\CurrentUser\My` of `Cert:\LocalMachine\My` |
| `Export-Certificate` | Exporteert alleen de publieke `.cer`-sleutel | Upload uitsluitend het `.cer`-bestand naar Entra ID |
| Application permissions | Rechten zonder ingelogde gebruiker (bijv. `User.Read.All`) | Vereist altijd eenmalige Admin Consent |
| `Connect-MgGraph` | Authenticeert tegen Microsoft Graph met `-CertificateThumbprint` | Gebruik altijd `-NoWelcome` in geautomatiseerde scripts |
| `Get-MgContext` | Toont actieve tenant, client-ID, scopes en authenticatietype | Bevestigt dat `AuthType` gelijk is aan `AppOnly` |

## Stappenplan en voorbeeldscript

Maak eerst een certificaat aan op de beheerhost en exporteer het publieke gedeelte (`.cer`) om te uploaden onder **Entra ID > App registrations > Certificates & secrets**. Ken daarna de minimaal benodigde **Application permissions** toe en verleen **Admin consent**.

```powershell change
# 1. Zelfondertekend certificaat genereren voor unattended Graph-toegang
$certParams = @{
    Subject           = 'CN=Graph-Automation-Reporting'
    CertStoreLocation = 'Cert:\LocalMachine\My'
    KeyExportPolicy   = 'NonExportable'
    KeySpec           = 'Signature'
    KeyLength         = 2048
    HashAlgorithm     = 'SHA256'
    NotAfter          = (Get-Date).AddYears(2)
}
$cert = New-SelfSignedCertificate @certParams

# 2. Alleen het publieke certificaat exporteren voor upload in Entra ID
$cerPad = 'C:\Beheer\Certs\Graph-Automation-Reporting.cer'
New-Item -ItemType Directory -Path (Split-Path $cerPad) -Force | Out-Null
Export-Certificate -Cert $cert -FilePath $cerPad | Out-Null

Write-Output "Thumbprint: $($cert.Thumbprint)"
Write-Output "Publiek certificaat opgeslagen op: $cerPad"
```

Verbind vervolgens in het beheerscript via de thumbprint, tenant-ID en applicatie-ID (bij voorkeur uit omgevingsvariabelen of een secret vault).

```powershell safe
#Requires -Modules Microsoft.Graph.Authentication, Microsoft.Graph.Users
[CmdletBinding()]
param(
    [string]$TenantId   = $env:M365_TENANT_ID,
    [string]$ClientId   = $env:M365_CLIENT_ID,
    [string]$Thumbprint = $env:M365_CERT_THUMBPRINT
)

$ErrorActionPreference = 'Stop'

try {
    Connect-MgGraph -ClientId $ClientId -TenantId $TenantId -CertificateThumbprint $Thumbprint -NoWelcome

    $context = Get-MgContext
    Write-Output "Verbonden als AppOnly: $($context.AuthType) | Scopes: $($context.Scopes -join ', ')"

    $gebruikers = Get-MgUser -All -Property Id, DisplayName, UserPrincipalName, AccountEnabled |
        Where-Object { -not $_.AccountEnabled } |
        Select-Object DisplayName, UserPrincipalName

    $gebruikers | Export-Csv -Path 'C:\Beheer\Rapporten\UitgeschakeldeGebruikers.csv' -NoTypeInformation -Encoding UTF8
    Write-Output "Aantal uitgeschakelde accounts geëxporteerd: $($gebruikers.Count)"
}
finally {
    Disconnect-MgGraph | Out-Null
}
```

## Voorbeeld

```text output
Thumbprint: 9A4F2C81E0B7D6134F5A8C2E11B09D4A7C6E3B12
Publiek certificaat opgeslagen op: C:\Beheer\Certs\Graph-Automation-Reporting.cer
Verbonden als AppOnly: AppOnly | Scopes: User.Read.All
Aantal uitgeschakelde accounts geëxporteerd: 14
```

## Veelvoorkomende fouten

- **Delegated permissions in plaats van Application permissions gekozen**: Bij certificaatauthenticatie worden delegated scopes genegeerd, wat leidt tot `403 Forbidden`. Kies in Entra ID altijd **Application permissions** en klik op **Grant admin consent**.
- **Privésleutel niet toegankelijk voor service-account**: Een certificaat in `Cert:\CurrentUser\My` is onzichtbaar voor een geplande taak onder een ander account. Installeer het certificaat in `Cert:\LocalMachine\My` en geef het taakaccount leesrechten op de privésleutel via `certlm.msc`.
- **Verlopen certificaat breekt nachtelijke taken**: Plan een monitoring-check die waarschuwt wanneer `NotAfter` binnen 30 dagen ligt, en upload het nieuwe `.cer`-bestand vóór de vervaldatum (Entra ID ondersteunt meerdere actieve certificaten tegelijk).
- **Verouderde Graph-submodules**: Meng geen verschillende versies van `Microsoft.Graph.Authentication` en `Microsoft.Graph.Users`; houd alle Graph-modules op dezelfde releaseversie.

## Controle achteraf

```powershell safe
# Controleer geldigheid van het lokale certificaat en actieve Graph-sessie
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -eq 'CN=Graph-Automation-Reporting' } |
    Select-Object Subject, Thumbprint, HasPrivateKey, NotAfter
```

---
id: auto-m365-exchange-online-bulk-beheer
title: Exchange Online mailboxen en aliassen in bulk beheren
category: automatisering
subcategory: PowerShell
description: Mailboxen, proxy-aliassen en gedeelde postvakken in Exchange Online betrouwbaar en herhaalbaar automatiseren via ExchangeOnlineManagement.
kind: script
platform: PowerShell 7 / Exchange Online
difficulty: gemiddeld
tech: [PowerShell, Exchange Online, Microsoft 365]
tags: [Exchange Online, ExchangeOnlineManagement, Shared Mailbox, alias, bulk, CSV, PowerShell, Connect-ExchangeOnline, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [auto-m365-graph-app-only-certificaat, powershell-active-directory-bulk-onderhoud, auto-win-ad-joiner-mover-leaver-pipeline]
status: practice
errorcodes: []
source: Microsoft Learn Exchange Online PowerShell V3 | https://learn.microsoft.com/en-us/powershell/exchange/exchange-online-powershell-v2 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig gedeelde postvakken aanmaken, e-mailaliassen toevoegen en rechten uitdelen in het Exchange Admin Center is traag en foutgevoelig. Met de `ExchangeOnlineManagement` V3-module verwerk je wijzigingen in bulk vanuit een CSV-bestand, inclusief ondersteuning voor `-WhatIf` en uitgebreide logging.

## Kernonderdelen en opties

| Cmdlet | Functie | Voordeel in bulkscripts |
| --- | --- | --- |
| `Connect-ExchangeOnline` | Maakt verbinding (interactief of certificaat-gebaseerd) | Ondersteunt app-only via `-AppId`, `-Organization` en `-CertificateThumbprint` |
| `Get-EXOMailbox` | Snelle REST-gebaseerde opvraging van mailboxen | Veel sneller dan legacy `Get-Mailbox` bij grote tenants |
| `New-Mailbox -Shared` | Maakt een gedeeld postvak aan zonder licentie | Ondersteunt direct `-PrimarySmtpAddress` en `-DisplayName` |
| `Set-Mailbox -EmailAddresses` | Voegt aliassen toe met `@{Add='smtp:...'}` | Voorkomt dat bestaande aliassen worden overschreven |
| `Add-MailboxPermission` | Kent `FullAccess` toe aan een gebruiker of groep | Met `-AutoMapping:$false` blijft Outlook responsief |

## Stappenplan en voorbeeldscript

Bereid een CSV-bestand (`C:\Beheer\Input\shared-mailboxes.csv`) voor met de kolommen `DisplayName,Alias,PrimarySmtp,ExtraAliases,Members`, waarbij `ExtraAliases` en `Members` met een puntkomma (`;`) gescheiden waarden bevatten.

```powershell change
#Requires -Modules ExchangeOnlineManagement
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [ValidateScript({ Test-Path $_ })]
    [string]$CsvPad,

    [string]$Organization = $env:EXO_ORGANIZATION,
    [string]$AppId        = $env:EXO_APP_ID,
    [string]$Thumbprint   = $env:EXO_CERT_THUMBPRINT
)

$ErrorActionPreference = 'Stop'

Connect-ExchangeOnline -AppId $AppId -Organization $Organization -CertificateThumbprint $Thumbprint -ShowBanner:$false

try {
    $rijen = Import-Csv -Path $CsvPad -Encoding UTF8
    $log = [System.Collections.Generic.List[object]]::new()

    foreach ($rij in $rijen) {
        $bestaand = Get-EXOMailbox -Identity $rij.PrimarySmtp -ErrorAction SilentlyContinue

        if (-not $bestaand) {
            if ($PSCmdlet.ShouldProcess($rij.PrimarySmtp, 'Shared mailbox aanmaken')) {
                New-Mailbox -Shared -Name $rij.DisplayName -DisplayName $rij.DisplayName `
                    -Alias $rij.Alias -PrimarySmtpAddress $rij.PrimarySmtp | Out-Null
            }
            $actie = 'Aangemaakt'
        }
        else {
            $actie = 'Bestaand'
        }

        if (-not [string]::IsNullOrWhiteSpace($rij.ExtraAliases)) {
            $aliassen = $rij.ExtraAliases -split ';' | ForEach-Object { "smtp:$($_.Trim())" }
            if ($PSCmdlet.ShouldProcess($rij.PrimarySmtp, "Aliassen toevoegen: $($aliassen -join ', ')")) {
                Set-Mailbox -Identity $rij.PrimarySmtp -EmailAddresses @{ Add = $aliassen }
            }
        }

        foreach ($lid in ($rij.Members -split ';' | Where-Object { $_.Trim() })) {
            if ($PSCmdlet.ShouldProcess($rij.PrimarySmtp, "FullAccess toekennen aan $($lid.Trim())")) {
                Add-MailboxPermission -Identity $rij.PrimarySmtp -User $lid.Trim() `
                    -AccessRights FullAccess -AutoMapping:$false -ErrorAction SilentlyContinue | Out-Null
            }
        }

        $log.Add([pscustomobject]@{
            PrimarySmtp = $rij.PrimarySmtp
            Status      = $actie
            Tijdstip    = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        })
    }

    $log | Format-Table -AutoSize
}
finally {
    Disconnect-ExchangeOnline -Confirm:$false
}
```

## Voorbeeld

```text output
PrimarySmtp              Status     Tijdstip
===========              ======     ========
servicedesk@contoso.nl   Aangemaakt 2026-12-09 20:14:02
facturatie@contoso.nl    Bestaand   2026-12-09 20:14:05
inkoop@contoso.nl        Aangemaakt 2026-12-09 20:14:09
```

## Veelvoorkomende fouten

- **Bestaande aliassen overschrijven**: Gebruik altijd `-EmailAddresses @{ Add = 'smtp:alias@domein.nl' }` in plaats van `-EmailAddresses 'smtp:alias@domein.nl'`, anders vervang je alle bestaande adressen.
- **Hoofdlettergevoeligheid van `SMTP:` vs `smtp:`**: Een adres met hoofdletters `SMTP:` is het primaire antwoordadres; secundaire aliassen krijgen altijd kleine letters `smtp:`.
- **Throttling bij grote aantallen**: Gebruik `Get-EXOMailbox` (REST) in plaats van `Get-Mailbox` en haal alleen benodigde eigenschappen op via `-PropertySets` om Exchange Online-limieten te vermijden.
- **Vergeten sessie af te sluiten**: Zonder `Disconnect-ExchangeOnline -Confirm:$false` in een `finally`-blok blijven sessies openstaan, waardoor je bij herhaalde runs tegen het maximale aantal gelijktijdige sessies aanloopt.

## Controle achteraf

```powershell safe
# Verifieer aliassen en rechten van een nieuw aangemaakt gedeeld postvak
Get-EXOMailbox -Identity 'servicedesk@contoso.nl' -PropertySets Minimum, Delivery |
    Select-Object DisplayName, RecipientTypeDetails, PrimarySmtpAddress, EmailAddresses

Get-EXOMailboxPermission -Identity 'servicedesk@contoso.nl' |
    Where-Object { $_.User -notlike 'NT AUTHORITY*' } |
    Select-Object User, AccessRights
```

---
id: auto-m365-teams-kanalen-provisioning-graph
title: Microsoft Teams en kanalen gestandaardiseerd aanmaken via Graph API
category: automatisering
subcategory: Cloud en provisioning
description: Projectteams, standaardkanalen en bijbehorende SharePoint-sites geautomatiseerd en uniform aanmaken via Microsoft Graph PowerShell.
kind: procedure
platform: PowerShell 7 / Microsoft 365
difficulty: gemiddeld
tech: [PowerShell, Microsoft Graph, Microsoft Teams, SharePoint Online]
tags: [Microsoft Teams, SharePoint, provisioning, Microsoft Graph, New-MgTeam, kanalen, governance, PowerShell, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-m365-graph-app-only-certificaat, powershell-graph-api-automatisering-basis, auto-azure-logic-apps-power-automate-it]
status: practice
errorcodes: []
source: Microsoft Learn Microsoft Graph Teams API | https://learn.microsoft.com/en-us/graph/api/team-post | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wildgroei aan inconsistente Teams-omgevingen bemoeilijkt informatiebeheer en toegangsbeveiliging. Door teams, eigenaren, leden en vaste kanalen via de Microsoft Graph API aan te maken, dwing je naamgevingsconventies, zichtbaarheid (`Private`) en een uniforme kanaal- en SharePoint-structuur af.

## Kernonderdelen en opties

| Onderdeel | Functie | Belangrijk detail |
| --- | --- | --- |
| `New-MgTeam` | Maakt asynchroon een nieuw team inclusief M365-groep en SharePoint-site aan | Gebruikt `template@odata.bind` met `standard` |
| `members` array | Voegt direct de eerste eigenaar(s) toe bij creatie | Vereist minimaal één `owner` met `@odata.type = '#microsoft.graph.aadUserConversationMember'` |
| `New-MgTeamChannel` | Voegt extra standaard- of privékanalen toe | Wacht eerst tot het team volledig is geprovisioned |
| `Get-MgGroup` | Controleert of een team met dezelfde naam al bestaat | Zorgt voor idempotentie en voorkomt dubbele teams |
| `Team.Create` / `Channel.Create` | Benodigde Graph Application permissions | Admin consent vereist voor unattended uitvoering |

## Stappenplan en voorbeeldscript

Het onderstaande script controleert eerst of een projectteam al bestaat, maakt het team aan met de `standard`-sjabloon, wacht tot de Microsoft 365-groep beschikbaar is en richt daarna de vaste kanalen in.

```powershell change
#Requires -Modules Microsoft.Graph.Authentication, Microsoft.Graph.Groups, Microsoft.Graph.Teams, Microsoft.Graph.Users
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^PRJ-[0-9]{4}-.+$')]
    [string]$TeamNaam,

    [Parameter(Mandatory)]
    [string]$Beschrijving,

    [Parameter(Mandatory)]
    [string]$EigenaarUpn,

    [string[]]$StandaardKanalen = @('Documentatie', 'Besluiten', 'Planning')
)

$ErrorActionPreference = 'Stop'

# Veronderstelt actieve Graph-verbinding via Connect-MgGraph
$bestaand = Get-MgGroup -Filter "displayName eq '$TeamNaam'" -ConsistencyLevel eventual
if ($bestaand) {
    Write-Warning "Team '$TeamNaam' bestaat al (GroupId: $($bestaand.Id)). Provisioning overgeslagen."
    return
}

$eigenaar = Get-MgUser -UserId $EigenaarUpn -Property Id, UserPrincipalName

$teamBody = @{
    'template@odata.bind' = "https://graph.microsoft.com/v1.0/teamsTemplates('standard')"
    displayName           = $TeamNaam
    description           = $Beschrijving
    visibility            = 'Private'
    members               = @(
        @{
            '@odata.type'     = '#microsoft.graph.aadUserConversationMember'
            roles             = @('owner')
            'user@odata.bind' = "https://graph.microsoft.com/v1.0/users('$($eigenaar.Id)')"
        }
    )
}

Write-Output "Team '$TeamNaam' wordt aangevraagd bij Microsoft Graph..."
New-MgTeam -BodyParameter $teamBody | Out-Null

# Wacht tot de onderliggende groep en het team beschikbaar zijn (asynchrone creatie)
$teamGroep = $null
for ($i = 1; $i -le 12; $i++) {
    Start-Sleep -Seconds 10
    $teamGroep = Get-MgGroup -Filter "displayName eq '$TeamNaam'" -ConsistencyLevel eventual
    if ($teamGroep) { break }
}

if (-not $teamGroep) {
    throw "Time-out bij wachten op aanmaak van team '$TeamNaam'."
}

foreach ($kanaal in $StandaardKanalen) {
    New-MgTeamChannel -TeamId $teamGroep.Id -DisplayName $kanaal -MembershipType 'standard' | Out-Null
    Write-Output "Kanaal toegevoegd: $kanaal"
}

Write-Output "Provisioning voltooid voor '$TeamNaam' (TeamId: $($teamGroep.Id))."
```

## Voorbeeld

```text output
Team 'PRJ-2026-Netwerkvernieuwing' wordt aangevraagd bij Microsoft Graph...
Kanaal toegevoegd: Documentatie
Kanaal toegevoegd: Besluiten
Kanaal toegevoegd: Planning
Provisioning voltooid voor 'PRJ-2026-Netwerkvernieuwing' (TeamId: 7c3e9a12-4b51-4e92-8a61-2f19d0c8b431).
```

## Veelvoorkomende fouten

- **Direct kanalen aanmaken zonder te wachten**: `New-MgTeam` werkt asynchroon (HTTP `202 Accepted`). Direct daarna `New-MgTeamChannel` aanroepen veroorzaakt een `404 NotFound`; bouw altijd een polling-lus in.
- **Geen eigenaar meegegeven bij app-only aanroep**: Bij app-only authenticatie is er geen ingelogde gebruiker die automatisch eigenaar wordt. Zonder `members`-blok met ten minste één `owner` weigert de API het verzoek.
- **Ongeldige tekens in kanaalnamen**: Teams staat tekens zoals `#`, `%`, `&`, `*`, `{`, `}`, `\`, `/`, `:` en `~` niet toe in kanaalnamen; valideer invoer vooraf met een reguliere expressie.
- **SharePoint-site nog niet direct bereikbaar**: De gekoppelde SharePoint-site wordt enkele tientallen seconden na het team aangemaakt; vraag de site-URL pas op nadat het `General`-kanaal bestaat.

## Controle achteraf

```powershell safe
# Controleer het team, de kanalen en de gekoppelde SharePoint-site
$teamId = '7c3e9a12-4b51-4e92-8a61-2f19d0c8b431'
Get-MgTeamChannel -TeamId $teamId | Select-Object DisplayName, MembershipType
Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/groups/$teamId/sites/root?`$select=webUrl,displayName"
```

---
id: auto-m365-intune-graph-compliance-rapport
title: Intune compliance- en BitLocker-status rapporteren via Graph
category: automatisering
subcategory: Cloud en provisioning
description: Niet-conforme Intune-apparaten, laatste check-in en versleutelingsstatus geautomatiseerd opvragen en exporteren met Microsoft Graph PowerShell.
kind: script
platform: PowerShell 7 / Microsoft Intune
difficulty: gemiddeld
tech: [PowerShell, Microsoft Intune, Microsoft Graph]
tags: [Intune, compliance, BitLocker, Microsoft Graph, rapportage, managedDevices, endpointbeheer, PowerShell, automatisering]
wp: [B1-K2-W2, P2-K1-W2]
related: [auto-m365-graph-app-only-certificaat, powershell-graph-api-automatisering-basis, auto-win-wmi-cim-remote-patching-rapport]
status: practice
errorcodes: []
source: Microsoft Learn Intune Managed Devices Graph API | https://learn.microsoft.com/en-us/graph/api/resources/intune-devices-manageddevice | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een moderne werkplekomgeving moet je snel inzicht hebben in endpoints die niet voldoen aan het compliancebeleid, al lang niet hebben ingecheckt of waarvan schijfversleuteling ontbreekt. Met Microsoft Graph PowerShell genereer je dagelijks een gestructureerd overzicht voor servicedesk en securitybeheer zonder handmatig exports uit het Intune-portaal te klikken.

## Kernonderdelen en opties

| Onderdeel | Functie | Benodigde permissie |
| --- | --- | --- |
| `Get-MgDeviceManagementManagedDevice` | Haalt alle beheerde Windows-, macOS-, iOS- en Android-apparaten op | `DeviceManagementManagedDevices.Read.All` |
| `ComplianceState` | Geeft status terug zoals `compliant`, `noncompliant`, `inGracePeriod` | Onderdeel van `managedDevice` |
| `IsEncrypted` | Booleaanse indicatie of schijfversleuteling (zoals BitLocker) actief is | Onderdeel van `managedDevice` |
| `LastSyncDateTime` | Tijdstip van laatste Intune-synchronisatie | Handig om inactieve (>30 dagen) endpoints op te sporen |
| `Export-Csv` / `ConvertTo-Html` | Slaat het rapport op voor audit, mail of Power BI | Gebruik `-Encoding UTF8` voor juiste tekenweergave |

## Stappenplan en voorbeeldscript

Het script haalt alle Windows-apparaten op uit Intune, filtert op niet-conforme, onversleutelde of verouderde endpoints en exporteert zowel een samenvatting als een gedetailleerd CSV-rapport.

```powershell safe
#Requires -Modules Microsoft.Graph.Authentication, Microsoft.Graph.DeviceManagement
[CmdletBinding()]
param(
    [int]$MaxDagenGeenSync = 30,
    [string]$UitvoerMap    = 'C:\Beheer\Rapporten\Intune'
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $UitvoerMap -Force | Out-Null

# Veronderstelt actieve app-only of interactieve sessie met DeviceManagementManagedDevices.Read.All
$grensDatum = (Get-Date).AddDays(-$MaxDagenGeenSync)

$eigenschappen = @(
    'DeviceName', 'UserPrincipalName', 'OperatingSystem', 'OsVersion',
    'ComplianceState', 'IsEncrypted', 'LastSyncDateTime', 'SerialNumber'
)

$apparaten = Get-MgDeviceManagementManagedDevice -All -Filter "operatingSystem eq 'Windows'" -Property $eigenschappen

$rapport = foreach ($app in $apparaten) {
    $dagenOffline = if ($app.LastSyncDateTime) {
        [math]::Round(((Get-Date) - $app.LastSyncDateTime).TotalDays, 1)
    } else { 999 }

    $aandachtspunt = ($app.ComplianceState -ne 'compliant') -or
                     (-not $app.IsEncrypted) -or
                     ($app.LastSyncDateTime -lt $grensDatum)

    [pscustomobject]@{
        DeviceName        = $app.DeviceName
        Gebruiker         = $app.UserPrincipalName
        OsVersion         = $app.OsVersion
        ComplianceState   = $app.ComplianceState
        BitLockerActief   = $app.IsEncrypted
        LaatsteSync       = $app.LastSyncDateTime
        DagenOffline      = $dagenOffline
        ActieVereist      = $aandachtspunt
    }
}

$datum = Get-Date -Format 'yyyyMMdd'
$csvPad = Join-Path $UitvoerMap "Intune-Compliance-$datum.csv"
$rapport | Where-Object { $_.ActieVereist } |
    Sort-Object ComplianceState, DagenOffline -Descending |
    Export-Csv -Path $csvPad -NoTypeInformation -Encoding UTF8

$totaal       = $rapport.Count
$nietConform  = ($rapport | Where-Object { $_.ComplianceState -eq 'noncompliant' }).Count
$onversleuteld = ($rapport | Where-Object { -not $_.BitLockerActief }).Count
$inactief     = ($rapport | Where-Object { $_.DagenOffline -gt $MaxDagenGeenSync }).Count

Write-Output "Totaal Windows-apparaten : $totaal"
Write-Output "Niet-conform             : $nietConform"
Write-Output "Zonder schijfversleuteling: $onversleuteld"
Write-Output "Langer dan $MaxDagenGeenSync d offline : $inactief"
Write-Output "Rapport opgeslagen op    : $csvPad"
```

## Voorbeeld

```text output
Totaal Windows-apparaten : 248
Niet-conform             : 9
Zonder schijfversleuteling: 3
Langer dan 30 d offline : 12
Rapport opgeslagen op    : C:\Beheer\Rapporten\Intune\Intune-Compliance-20261209.csv
```

## Veelvoorkomende fouten

- **Ontbrekende `-All`-parameter**: Zonder `-All` geeft `Get-MgDeviceManagementManagedDevice` standaard alleen de eerste pagina (vaak 100 of 1000 resultaten) terug, waardoor apparaten ongemerkt ontbreken in het rapport.
- **Verkeerde interpretatie van `IsEncrypted`**: `IsEncrypted` toont de laatst gerapporteerde status bij de laatste check-in. Bij nieuwe Autopilot-apparaten kan het enkele uren duren voordat BitLocker-status is gesynchroniseerd.
- **Te ruime Graph-rechten**: Voor rapportage is `DeviceManagementManagedDevices.Read.All` voldoende; vermijd `ReadWrite.All` op een read-only rapportage-app.
- **Filterfout op OS-naam**: OData-filters zijn gevoelig voor aanhalingstekens en exacte waarden (`operatingSystem eq 'Windows'`). Test filters eerst op een kleine subset met `-Top 10`.

## Controle achteraf

```powershell safe
# Controleer het gegenereerde CSV-rapport en toon de eerste 5 aandachtspunten
Import-Csv -Path "C:\Beheer\Rapporten\Intune\Intune-Compliance-$(Get-Date -Format 'yyyyMMdd').csv" |
    Select-Object -First 5 DeviceName, ComplianceState, BitLockerActief, DagenOffline |
    Format-Table -AutoSize
```

---
id: auto-azure-automation-runbooks-managed-id
title: Azure Automation Runbooks draaien met Managed Identity
category: automatisering
subcategory: Cloud en provisioning
description: Geplande Azure- en hybride beheerscripts veilig uitvoeren in Azure Automation Runbooks met System-Assigned Managed Identity zonder opgeslagen wachtwoorden.
kind: procedure
platform: Azure / PowerShell 7.2
difficulty: gemiddeld
tech: [Azure Automation, PowerShell, Managed Identity, Azure]
tags: [Azure Automation, Runbook, Managed Identity, Hybrid Runbook Worker, PowerShell, Connect-AzAccount, Connect-MgGraph, scheduling, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [auto-m365-graph-app-only-certificaat, auto-azure-logic-apps-power-automate-it, geplande-taak-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Azure Automation Managed Identity | https://learn.microsoft.com/en-us/azure/automation/enable-managed-identity-for-automation | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Lokale geplande taken op een beheerserver vormen een single point of failure en vereisen beheer van certificaten of wachtwoorden. Met Azure Automation Runbooks en een **System-Assigned Managed Identity** draai je PowerShell-scripts in de cloud (of via een Hybrid Runbook Worker on-premises) terwijl Azure de authenticatie en sleutelrotatie volledig overneemt.

## Kernonderdelen en opties

| Onderdeel | Functie | Toepassing |
| --- | --- | --- |
| System-Assigned Managed Identity | Automatisch beheerde Entra ID-identiteit gekoppeld aan het Automation Account | Authenticatie naar Azure RBAC en Microsoft Graph zonder secrets |
| PowerShell 7.2 Runtime Environment | Uitvoeringsomgeving met eigen moduleversies (`Az`, `Microsoft.Graph`) | Voorkomt conflicten met oudere PowerShell 5.1-modules |
| `Connect-AzAccount -Identity` | Logt in op Azure met de Managed Identity van het Automation Account | Starten/stoppen van VM's, tags controleren, kostenbeheer |
| `Connect-MgGraph -Identity` | Logt in op Microsoft Graph met dezelfde Managed Identity | Vereist vooraf toegekende Graph App Role-toewijzingen |
| Hybrid Runbook Worker | Agent op een on-premises of Azure Arc-server | Voert runbooks uit tegen lokale AD of interne netwerkbronnen |

## Stappenplan en voorbeeldscript

Schakel op het Automation Account onder **Identity** de **System assigned** status in. Ken daarna via Azure RBAC de minimaal benodigde rol toe (bijvoorbeeld `Virtual Machine Contributor` op een specifieke Resource Group) en publiceer het onderstaande runbook om ontwikkel-VM's buiten werktijd automatisch te stoppen (deallocate).

```powershell change
<#
.SYNOPSIS
    Stopt Azure VM's met tag AutoShutdown=True via Managed Identity.
#>
[CmdletBinding()]
param(
    [string]$TagNaam   = 'AutoShutdown',
    [string]$TagWaarde = 'True',
    [switch]$AlleenRapportage
)

$ErrorActionPreference = 'Stop'

# Authenticeren met de System-Assigned Managed Identity
Connect-AzAccount -Identity | Out-Null
$context = Get-AzContext
Write-Output "Actieve subscriptie: $($context.Subscription.Name) ($($context.Subscription.Id))"

$vms = Get-AzVM -Status | Where-Object {
    $_.Tags[$TagNaam] -eq $TagWaarde -and $_.PowerState -eq 'VM running'
}

if (-not $vms) {
    Write-Output "Geen draaiende VM's gevonden met tag $TagNaam=$TagWaarde."
    return
}

foreach ($vm in $vms) {
    if ($AlleenRapportage) {
        Write-Output "[TEST] Zou VM stoppen: $($vm.Name) in $($vm.ResourceGroupName)"
    }
    else {
        Write-Output "VM wordt gedealloceerd: $($vm.Name) in $($vm.ResourceGroupName)"
        Stop-AzVM -ResourceGroupName $vm.ResourceGroupName -Name $vm.Name -Force -NoWait | Out-Null
    }
}

Write-Output "Verwerkt aantal VM's: $($vms.Count)"
```

Wil je de Managed Identity ook voor Microsoft Graph gebruiken, wijs dan eenmalig de Graph Application Role toe via PowerShell (met een Global Admin of Privileged Role Admin):

```powershell change
# Eenmalige toewijzing van User.Read.All aan de Managed Identity van het Automation Account
$miObjectId  = '<MANAGED_IDENTITY_OBJECT_ID>'
$graphSp     = Get-MgServicePrincipal -Filter "appId eq '00000003-0000-0000-c000-000000000000'"
$appRole     = $graphSp.AppRoles | Where-Object { $_.Value -eq 'User.Read.All' }

New-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $miObjectId -BodyParameter @{
    principalId = $miObjectId
    resourceId  = $graphSp.Id
    appRoleId   = $appRole.Id
}
```

## Voorbeeld

```text output
Actieve subscriptie: Prod-Infrastructuur (a1b2c3d4-0000-4000-8000-112233445566)
VM wordt gedealloceerd: vm-dev-app01 in rg-dev-werkplek
VM wordt gedealloceerd: vm-dev-sql01 in rg-dev-werkplek
Verwerkt aantal VM's: 2
```

## Veelvoorkomende fouten

- **Ontbrekende modules in de Runtime Environment**: `Connect-AzAccount` of `Connect-MgGraph` faalt met `CommandNotFoundException` als de juiste modules niet in de gekoppelde PowerShell 7.2 Runtime Environment zijn geïnstalleerd.
- **Runbook wel opgeslagen maar niet gepubliceerd**: Een schema (Schedule) voert altijd de **Published** versie uit, niet de Draft-versie. Klik na elke wijziging op **Publish**.
- **Verkeerde RBAC-scope**: Zonder roltoewijzing op subscriptie- of resourcegroupniveau retourneert `Get-AzVM` een lege lijst zonder duidelijke foutmelding.
- **3-uur limiet van sandbox-runbooks**: Cloud-runbooks worden na 3 uur afgebroken (Fair Share). Splits grote bulkoperaties op of gebruik een Hybrid Runbook Worker voor langlopende taken.

## Controle achteraf

```powershell safe
# Controleer de status van de laatste 5 runbook-jobs in Azure Automation
Get-AzAutomationJob -ResourceGroupName 'rg-automation' -AutomationAccountName 'aa-beheer-prod' |
    Select-Object -First 5 RunbookName, Status, StartTime, EndTime |
    Format-Table -AutoSize
```

---
id: auto-azure-logic-apps-power-automate-it
title: Low-code IT-workflows bouwen met Azure Logic Apps
category: automatisering
subcategory: Cloud en provisioning
description: Event-driven IT-workflows voor monitoringalerts, goedkeuringen, tickets en Teams-meldingen opzetten met Azure Logic Apps zonder eigen servers.
kind: concept
platform: Azure Logic Apps / Microsoft 365
difficulty: gemiddeld
tech: [Azure Logic Apps, Webhooks, Microsoft Teams, REST API]
tags: [Azure Logic Apps, Power Automate, low-code, webhook, Teams, ITSM, workflow, JSON, event-driven, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [webhooks-event-driven-automatisering, auto-azure-automation-runbooks-managed-id, auto-m365-teams-kanalen-provisioning-graph]
status: practice
errorcodes: []
source: Microsoft Learn Azure Logic Apps Overview | https://learn.microsoft.com/en-us/azure/logic-apps/logic-apps-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke automatisering vraagt om een maatwerkscript op een server. Voor het koppelen van SaaS-diensten — zoals een Azure Monitor-alert omzetten naar een ITSM-ticket, een goedkeuringsverzoek sturen naar een manager en een melding plaatsen in een Teams-kanaal — bieden **Azure Logic Apps** een beheerde, event-driven workflow-engine met ingebouwde connectors, retry-beleid en run-historie.

## Kernonderdelen en opties

| Onderdeel | Functie | Wanneer gebruiken |
| --- | --- | --- |
| Logic Apps Consumption | Pay-per-execution, serverless | Incidentele alerts, webhooks en lichte IT-workflows |
| Logic Apps Standard | Single-tenant op App Service Plan, VNet-integratie | Hoge volumes, lokale netwerktoegang of Git/CI-CD-beheer |
| HTTP Request Trigger | Ontvangt JSON-payloads via een beveiligde webhook-URL | Koppeling met Azure Monitor, SIEM, GitHub of ITSM-tools |
| Managed Connectors | Kant-en-klare acties voor Teams, Office 365, ServiceNow, Entra ID | Snelle integratie zonder zelf OAuth-tokens te vernieuwen |
| Secure Inputs / Outputs | Verbergt gevoelige velden in de run-historie | Verplicht bij tokens, e-mailinhoud of persoonsgegevens |

## Stappenplan en voorbeeldscript

Een typische IT-alertworkflow bestaat uit een **HTTP-trigger**, een **Condition** op ernstniveau (`Sev0`/`Sev1`), een HTTP-actie richting het ticketsysteem en een melding naar Microsoft Teams. Onderstaande fragmenten tonen de JSON-definitie van de workflow (Consumption) en een PowerShell-testaanroep.

```json
{
  "triggers": {
    "When_a_HTTP_request_is_received": {
      "type": "Request",
      "kind": "Http",
      "inputs": {
        "schema": {
          "type": "object",
          "properties": {
            "alertNaam": { "type": "string" },
            "severity":  { "type": "string" },
            "resource":  { "type": "string" },
            "tijdstip":  { "type": "string" }
          },
          "required": ["alertNaam", "severity", "resource"]
        }
      }
    }
  },
  "actions": {
    "Controleer_Hoge_Prioriteit": {
      "type": "If",
      "expression": {
        "or": [
          { "equals": ["@triggerBody()?['severity']", "Sev0"] },
          { "equals": ["@triggerBody()?['severity']", "Sev1"] }
        ]
      },
      "actions": {
        "Maak_ITSM_Ticket": {
          "type": "Http",
          "inputs": {
            "method": "POST",
            "uri": "https://itsm.contoso.nl/api/v1/incidents",
            "headers": {
              "Authorization": "Bearer <ITSM_API_TOKEN>",
              "Content-Type": "application/json"
            },
            "body": {
              "title": "@{triggerBody()?['alertNaam']} op @{triggerBody()?['resource']}",
              "priority": "High"
            }
          },
          "runtimeConfiguration": {
            "secureData": { "properties": ["inputs"] }
          }
        }
      }
    }
  }
}
```

Test de webhook-trigger vanuit PowerShell met een voorbeeldpayload:

```powershell safe
$webhookUrl = $env:LOGICAPP_ALERT_WEBHOOK_URL

$payload = @{
    alertNaam = 'Schijfruimte kritiek (<5%)'
    severity  = 'Sev1'
    resource  = 'srv-sql-01.contoso.nl'
    tijdstip  = (Get-Date).ToString('o')
} | ConvertTo-Json

$response = Invoke-RestMethod -Method Post -Uri $webhookUrl -Body $payload -ContentType 'application/json'
Write-Output "Webhook verzonden; antwoordstatus ontvangen."
```

## Voorbeeld

```text output
Run ID    : 08584921048291048219048219048CU12
Trigger   : When_a_HTTP_request_is_received (Succeeded, 0.12s)
Actie 1   : Controleer_Hoge_Prioriteit (Expression result: true)
Actie 2   : Maak_ITSM_Ticket (HTTP 201 Created, 0.84s)
Actie 3   : Post_message_in_Teams_channel (Succeeded, 0.45s)
```

## Veelvoorkomende fouten

- **Gebruikersaccount gebruiken voor Teams/Mail-connectors**: Wanneer een workflow draait onder het account van een individuele beheerder, stopt de workflow zodra die medewerker vertrekt of het wachtwoord wijzigt. Gebruik waar mogelijk een Managed Identity of een dedicated service-account.
- **Geen JSON-schema of invoervalidatie op de HTTP-trigger**: Zonder schema en IP-restrictie (of SAS/OAuth-beveiliging) kan een foutief of ongeautoriseerd verzoek mislukte runs en onverwachte kosten veroorzaken.
- **Geen retry-policy of foutafhandeling (`Configure run after`)**: Externe API's geven soms tijdelijk HTTP `429` of `503`. Configureer exponential retry en een foutpad dat een beheerder waarschuwt bij `has failed`.
- **Gevoelige data zichtbaar in Run History**: Schakel **Secure Inputs** en **Secure Outputs** in op HTTP-acties met API-keys of haal geheimen op via de Azure Key Vault-connector met Managed Identity.

## Controle achteraf

```powershell safe
# Controleer de laatste 5 uitvoeringen van een Consumption Logic App
Get-AzLogicAppRunHistory -ResourceGroupName 'rg-automation' -Name 'la-it-alert-routing' |
    Select-Object -First 5 Name, Status, StartTime, EndTime |
    Format-Table -AutoSize
```

---
id: auto-win-winget-choco-app-update-script
title: Windows-software inventariseren en bijwerken met winget
category: automatisering
subcategory: PowerShell
description: Geïnstalleerde applicaties op Windows-beheerwerkplekken geautomatiseerd inventariseren, bijwerken en rapporteren met Windows Package Manager (winget).
kind: script
platform: Windows 11 / PowerShell 7
difficulty: beginner
tech: [Windows, winget, PowerShell]
tags: [winget, Windows Package Manager, software-updates, patching, inventarisatie, PowerShell, werkplekbeheer, JSON, automatisering]
wp: [B1-K2-W2, B1-K2-W1]
related: [geplande-taak-powershell, auto-win-wmi-cim-remote-patching-rapport, auto-m365-intune-graph-compliance-rapport]
status: practice
errorcodes: []
source: Microsoft Learn Windows Package Manager (winget) | https://learn.microsoft.com/en-us/windows/package-manager/winget/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerwerkplekken bevatten vaak tientallen losse tools zoals Git, VS Code, PowerShell 7, Python, 7-Zip en Azure CLI. Handmatig updaten kost tijd en leidt tot achterstallige kwetsbaarheden. Met `winget` (Windows Package Manager) automatiseer je zowel de inventarisatie als het stil bijwerken van pakketten, inclusief een exportbestand om nieuwe werkplekken identiek in te richten.

## Kernonderdelen en opties

| Commando / Vlag | Functie | Toepassing |
| --- | --- | --- |
| `winget upgrade` | Toont alle pakketten met een beschikbare update | Veilige controle vooraf zonder wijzigingen |
| `winget upgrade --all --silent` | Werkt alle ondersteunde pakketten stil bij | Geplande onderhoudstaak op beheerwerkplekken |
| `--accept-package-agreements` | Accepteert pakketlicenties automatisch | Voorkomt dat een unattended script blijft hangen |
| `--accept-source-agreements` | Accepteert bronvoorwaarden (zoals `winget` / `msstore`) | Noodzakelijk bij eerste run onder een nieuw profiel |
| `winget export -o <pad>` | Exporteert geïnstalleerde pakket-ID's naar JSON | Baseline vastleggen voor nieuwe werkplekken (`winget import`) |
| `winget pin add --id <ID>` | Zet een pakket vast op de huidige versie | Voorkomt ongewenste major upgrades (bijv. specifieke Python-versie) |

## Stappenplan en voorbeeldscript

Het onderstaande PowerShell-script controleert eerst of `winget` beschikbaar is, maakt een JSON-inventarisatie van de huidige software, slaat gepinde of uitgesloten pakketten over en werkt daarna alle toegestane pakketten stil bij met volledige logging.

```powershell change
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$LogMap = 'C:\Beheer\Logs\Winget',
    [string[]]$UitgeslotenIds = @('Python.Python.3.12', 'Oracle.VirtualBox')
)

$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $LogMap -Force | Out-Null

if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
    throw 'winget.exe is niet gevonden. Installeer App Installer via Microsoft Store of Intune.'
}

$datum = Get-Date -Format 'yyyyMMdd-HHmm'
$exportPad = Join-Path $LogMap "software-inventaris-$datum.json"
$logPad    = Join-Path $LogMap "winget-upgrade-$datum.log"

# 1. Huidige pakketlijst exporteren als baseline
winget export --output $exportPad --accept-source-agreements --disable-interactivity | Out-Null
Write-Output "Inventarisatie opgeslagen op: $exportPad"

# 2. Eventuele uitsluitingen tijdelijk pinnen zodat --all deze overslaat
foreach ($pkgId in $UitgeslotenIds) {
    winget pin add --id $pkgId --silent 2>$null | Out-Null
}

# 3. Overzicht van beschikbare updates tonen
Write-Output 'Beschikbare updates ophalen...'
$overzicht = winget upgrade --include-unknown --accept-source-agreements --disable-interactivity
$overzicht | Out-File -FilePath $logPad -Encoding UTF8

# 4. Updates uitvoeren (alleen als -WhatIf niet actief is)
if ($PSCmdlet.ShouldProcess($env:COMPUTERNAME, 'Alle ondersteunde winget-pakketten stil bijwerken')) {
    winget upgrade --all --silent --accept-package-agreements --accept-source-agreements `
        --disable-interactivity | Tee-Object -FilePath $logPad -Append
    Write-Output "Update-run afgerond (exitcode: $LASTEXITCODE). Logbestand: $logPad"
}
```

## Voorbeeld

```text output
Inventarisatie opgeslagen op: C:\Beheer\Logs\Winget\software-inventaris-20261209-2030.json
Beschikbare updates ophalen...
Found Git [Git.Git] Version 2.47.1
Successfully installed
Found Visual Studio Code [Microsoft.VisualStudioCode] Version 1.96.0
Successfully installed
Update-run afgerond (exitcode: 0). Logbestand: C:\Beheer\Logs\Winget\winget-upgrade-20261209-2030.log
```

## Veelvoorkomende fouten

- **`winget` werkt niet onder het `SYSTEM`-account**: `winget.exe` is een MSIX-app die standaard alleen in de `PATH` van ingelogde gebruikers staat. Voor uitvoering als `SYSTEM` (bijv. via Intune of Task Scheduler) moet je het volledige pad onder `C:\Program Files\WindowsApps\Microsoft.DesktopAppInstaller_*` opzoeken.
- **Script blijft hangen op bronvoorwaarden**: Zonder `--accept-source-agreements` en `--accept-package-agreements` wacht `winget` oneindig op gebruikersinvoer (`[Y] Yes / [N] No`).
- **Actieve applicaties blokkeren de installer**: Browser- of IDE-updates (zoals VS Code of Chrome) kunnen mislukken als het proces nog openstaat; plan updates bij voorkeur bij aanmelding of buiten werktijd.
- **Onbekende versienummers (`Unknown`)**: Sommige oudere installers rapporteren geen versienummer in het register; controleer `winget upgrade --include-unknown` handmatig voordat je deze blindelings meeneemt.

## Controle achteraf

```powershell safe
# Controleer resterende openstaande updates en gepinde pakketten
winget upgrade --accept-source-agreements --disable-interactivity
winget pin list
```

---
id: auto-win-wmi-cim-remote-patching-rapport
title: Multi-server patch-, uptime- en schijfruimterapportage via CIM
category: automatisering
subcategory: PowerShell
description: Parallel patchniveau, systeemuptime en vrije schijfruimte ophalen van meerdere Windows-servers via CIM-sessies over WinRM.
kind: script
platform: Windows Server / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, CIM, WinRM, Windows Server]
tags: [CIM, WMI, Get-CimInstance, New-CimSession, patching, uptime, schijfruimte, rapportage, Windows Server, automatisering]
wp: [B1-K2-W2, P2-K1-W2]
related: [powershell-cim-sessies-dcom-wsman-invoke-cimmethod, auto-win-winget-choco-app-update-script, geplande-taak-powershell]
status: practice
errorcodes: []
source: Microsoft Learn CimCmdlets Module | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een maandelijkse Patch Tuesday wil je snel verifiëren of alle Windows-servers de nieuwste cumulatieve update hebben geïnstalleerd, opnieuw zijn opgestart en nog voldoende vrije schijfruimte op de systeempartitie hebben. Met herbruikbare `CimSession`-objecten en parallelle verwerking verzamel je deze statusgegevens van tientallen servers in enkele seconden.

## Kernonderdelen en opties

| Onderdeel | Functie | Voordeel |
| --- | --- | --- |
| `New-CimSession` | Opent een WinRM-verbinding (TCP 5985/5986) naar doelservers | Hergebruikt dezelfde sessie voor meerdere queries |
| `Win32_OperatingSystem` | Levert OS-versie, buildnummer en `LastBootUpTime` | Berekent exacte uptime en controleert herstart na patching |
| `Win32_QuickFixEngineering` | Lijst met geïnstalleerde Windows-updates (`HotFixID`, `InstalledOn`) | Snel inzicht in de meest recente patchdatum |
| `Win32_LogicalDisk` | Schijfgrootte en vrije ruimte (`DriveType=3` voor vaste schijven) | Voorkomt dat Windows Update faalt door volle `C:`-schijf |
| `ForEach-Object -Parallel` | Voert queries gelijktijdig uit in PowerShell 7 | Verkort looptijd bij 50+ servers drastisch |

## Stappenplan en voorbeeldscript

Het onderstaande PowerShell 7-script leest een lijst met servernamen in, bouwt per server een CIM-sessie met korte time-out op en verzamelt OS-informatie, laatste hotfix, uptime en vrije ruimte op `C:`. Onbereikbare servers worden netjes gelogd zonder het script af te breken.

```powershell safe
#Requires -Version 7.0
[CmdletBinding()]
param(
    [string[]]$Servers = @('srv-dc01.contoso.nl', 'srv-app01.contoso.nl', 'srv-sql01.contoso.nl'),
    [int]$ThrottleLimit = 10,
    [string]$CsvUitvoer = 'C:\Beheer\Rapporten\Server-PatchStatus.csv'
)

$ErrorActionPreference = 'Stop'

$resultaten = $Servers | ForEach-Object -ThrottleLimit $ThrottleLimit -Parallel {
    $server = $_
    $session = $null
    try {
        $optie = New-CimSessionOption -Protocol Wsman
        $session = New-CimSession -ComputerName $server -SessionOption $optie -OperationTimeoutSec 15 -ErrorAction Stop

        $os = Get-CimInstance -CimSession $session -ClassName Win32_OperatingSystem
        $cSchijf = Get-CimInstance -CimSession $session -ClassName Win32_LogicalDisk -Filter "DeviceID='C:'"
        $laatstePatch = Get-CimInstance -CimSession $session -ClassName Win32_QuickFixEngineering |
            Where-Object { $_.InstalledOn } |
            Sort-Object InstalledOn -Descending |
            Select-Object -First 1

        $uptimeDagen = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalDays, 1)
        $vrijGb      = [math]::Round($cSchijf.FreeSpace / 1GB, 2)
        $vrijPct     = [math]::Round(($cSchijf.FreeSpace / $cSchijf.Size) * 100, 1)

        [pscustomobject]@{
            Server          = $server
            Status          = 'Online'
            OS              = $os.Caption
            LaatsteHotFix   = $laatstePatch.HotFixID
            PatchDatum      = $laatstePatch.InstalledOn.ToString('yyyy-MM-dd')
            UptimeDagen     = $uptimeDagen
            CSchijfVrijGB   = $vrijGb
            CSchijfVrijPct  = $vrijPct
            Foutmelding     = ''
        }
    }
    catch {
        [pscustomobject]@{
            Server          = $server
            Status          = 'Fout'
            OS              = ''
            LaatsteHotFix   = ''
            PatchDatum      = ''
            UptimeDagen     = $null
            CSchijfVrijGB   = $null
            CSchijfVrijPct  = $null
            Foutmelding     = $_.Exception.Message
        }
    }
    finally {
        if ($session) { Remove-CimSession -CimSession $session -ErrorAction SilentlyContinue }
    }
}

New-Item -ItemType Directory -Path (Split-Path $CsvUitvoer) -Force | Out-Null
$resultaten | Sort-Object Status, Server | Export-Csv -Path $CsvUitvoer -NoTypeInformation -Encoding UTF8
$resultaten | Format-Table Server, Status, LaatsteHotFix, PatchDatum, UptimeDagen, CSchijfVrijPct -AutoSize
```

## Voorbeeld

```text output
Server               Status LaatsteHotFix PatchDatum UptimeDagen CSchijfVrijPct
======               ====== ============= ========== =========== ==============
srv-app01.contoso.nl Online KB5048654     2026-12-08         1.2           34.8
srv-dc01.contoso.nl  Online KB5048654     2026-12-08         1.1           48.2
srv-sql01.contoso.nl Online KB5046616     2026-11-12        27.4           11.5
```

## Veelvoorkomende fouten

- **WinRM niet ingeschakeld of geblokkeerd door firewall**: Zonder `Enable-PSRemoting` of een toegestane firewallregel op TCP-poort 5985 (HTTP/Kerberos) of 5986 (HTTPS) faalt `New-CimSession` met een WinRM-verbindingsfout.
- **CIM-sessies niet opruimen**: Zonder `Remove-CimSession` in een `finally`-blok blijven open verbindingen geheugen en WinRM-slots bezet houden.
- **Ontbrekende `InstalledOn`-waarde in `Win32_QuickFixEngineering`**: Sommige updates hebben een lege datum; filter altijd op `Where-Object { $_.InstalledOn }` voordat je sorteert of `.ToString()` aanroept.
- **`-Parallel` gebruiken in Windows PowerShell 5.1**: De parameter `-Parallel` op `ForEach-Object` bestaat pas vanaf PowerShell 7.0. Gebruik in 5.1 een enkele `New-CimSession -ComputerName $Servers` die zelf meerdere hosts aanspreekt.

## Controle achteraf

```powershell safe
# Test WinRM-bereikbaarheid van een specifieke server voorafgaand aan een rapportagerun
Test-WSMan -ComputerName 'srv-sql01.contoso.nl'
```

---
id: auto-win-ad-joiner-mover-leaver-pipeline
title: Geautomatiseerde HR-naar-AD Joiner-Mover-Leaver pipeline
category: automatisering
subcategory: PowerShell
description: Gebruikerslevenscyclus (instroom, doorstroom en uitstroom) geautomatiseerd en idempotent verwerken vanuit een HR-export naar Active Directory.
kind: procedure
platform: Windows Server / Active Directory / PowerShell
difficulty: gevorderd
tech: [PowerShell, Active Directory, Microsoft Entra Connect, CSV]
tags: [Joiner-Mover-Leaver, IAM, Active Directory, HR-koppeling, onboarding, offboarding, idempotentie, PowerShell, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-active-directory-bulk-onderhoud, powershell-offboarding-leaver-script-rollback, auto-m365-exchange-online-bulk-beheer]
status: practice
errorcodes: []
source: Microsoft Learn ActiveDirectory PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige verwerking van nieuwe medewerkers (Joiners), functiewijzigingen (Movers) en uitdiensttredingen (Leavers) leidt vaak tot vergeten accounts, te ruime groepsrechten (privilege creep) en beveiligingsrisico's. Door het HR-systeem als gezaghebbende bron (Source of Truth) te koppelen via een idempotente PowerShell-pipeline worden AD-accounts en (via Entra Connect) Microsoft 365-accounts consistent en herleidbaar beheerd.

## Kernonderdelen en opties

| Fase | Trigger vanuit HR-feed | Automatische AD-acties |
| --- | --- | --- |
| Joiner | Nieuw `EmployeeID` met `Status=Active` | Account aanmaken, `EmployeeID` vastleggen, OU + afdelingsgroepen toewijzen |
| Mover | Bestaand `EmployeeID`, gewijzigde `Department` of `Title` | Attributen bijwerken, oude afdelingsgroep verwijderen, nieuwe toekennen |
| Leaver | Bestaand `EmployeeID`, `Status=Terminated` of verlopen `EndDate` | Account uitschakelen, verplaatsen naar `OU=Disabled`, groepen opschonen |
| Drempelwaarde (Safety Guard) | Meer dan X% wijzigingen of >10 leavers tegelijk | Pipeline pauzeren en beheerder waarschuwen tegen corrupte HR-export |
| Audit-log | Elke verwerkte mutatie | Vastleggen van tijdstip, `EmployeeID`, oude waarde en nieuwe waarde |

## Stappenplan en voorbeeldscript

Gebruik altijd een onveranderlijke sleutel zoals `EmployeeID` (niet de voor- of achternaam) om HR-rijen aan AD-accounts te koppelen. Het onderstaande script bevat een **veiligheidsdrempel** die uitvoering blokkeert wanneer een lege of corrupte CSV plotseling te veel accounts zou uitschakelen.

```powershell change
#Requires -Modules ActiveDirectory
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [ValidateScript({ Test-Path $_ })]
    [string]$HrCsvPad,

    [string]$BasisOu    = 'OU=Medewerkers,DC=contoso,DC=nl',
    [string]$DisabledOu = 'OU=UitDienst,DC=contoso,DC=nl',
    [int]$MaxLeaversPerRun = 10
)

$ErrorActionPreference = 'Stop'
$hrRijen = Import-Csv -Path $HrCsvPad -Encoding UTF8

# Veiligheidscontrole tegen corrupte of onvolledige HR-export
$aantalLeavers = ($hrRijen | Where-Object { $_.Status -eq 'Terminated' }).Count
if ($hrRijen.Count -eq 0 -or $aantalLeavers -gt $MaxLeaversPerRun) {
    throw "Veiligheidsstop: $($hrRijen.Count) rijen ontvangen met $aantalLeavers leavers (limiet: $MaxLeaversPerRun)."
}

foreach ($rij in $hrRijen) {
    $empId = $rij.EmployeeID.Trim()
    $adUser = Get-ADUser -Filter "EmployeeID -eq '$empId'" -Properties Department, Title, Enabled, EmployeeID

    # 1. JOINER: Nieuw actief account aanmaken
    if (-not $adUser -and $rij.Status -eq 'Active') {
        $sam = ($rij.FirstName.Substring(0,1) + $rij.LastName).ToLower() -replace '[^a-z0-9]', ''
        $sam = $sam.Substring(0, [math]::Min(20, $sam.Length))
        $upn = "$sam@contoso.nl"

        if ($PSCmdlet.ShouldProcess($upn, "Joiner aanmaken voor EmployeeID $empId")) {
            $initWachtwoord = ConvertTo-SecureString -String ([guid]::NewGuid().ToString('N') + 'Aa1!') -AsPlainText -Force
            New-ADUser -Name "$($rij.FirstName) $($rij.LastName)" `
                -GivenName $rij.FirstName -Surname $rij.LastName `
                -SamAccountName $sam -UserPrincipalName $upn `
                -EmployeeID $empId -Department $rij.Department -Title $rij.Title `
                -AccountPassword $initWachtwoord -ChangePasswordAtLogon $true `
                -Path $BasisOu -Enabled $true
            Write-Output "[JOINER] Aangemaakt: $upn (Afdeling: $($rij.Department))"
        }
        continue
    }

    # 2. MOVER: Attributen bijwerken bij wijziging
    if ($adUser -and $rij.Status -eq 'Active') {
        if ($adUser.Department -ne $rij.Department -or $adUser.Title -ne $rij.Title) {
            if ($PSCmdlet.ShouldProcess($adUser.SamAccountName, "Mover bijwerken naar $($rij.Department) / $($rij.Title)")) {
                Set-ADUser -Identity $adUser.DistinguishedName -Department $rij.Department -Title $rij.Title
                Write-Output "[MOVER] Bijgewerkt: $($adUser.SamAccountName) -> $($rij.Department) ($($rij.Title))"
            }
        }
        continue
    }

    # 3. LEAVER: Account uitschakelen en verplaatsen
    if ($adUser -and $rij.Status -eq 'Terminated' -and $adUser.Enabled) {
        if ($PSCmdlet.ShouldProcess($adUser.SamAccountName, 'Leaver uitschakelen en verplaatsen')) {
            Disable-ADAccount -Identity $adUser.DistinguishedName
            Move-ADObject -Identity $adUser.DistinguishedName -TargetPath $DisabledOu
            Write-Output "[LEAVER] Uitgeschakeld en verplaatst: $($adUser.SamAccountName)"
        }
    }
}
```

## Voorbeeld

```text output
[JOINER] Aangemaakt: jdevries@contoso.nl (Afdeling: Financiën)
[MOVER] Bijgewerkt: mbakker -> IT-Beheer (Senior Systeembeheerder)
[LEAVER] Uitgeschakeld en verplaatst: pjanssen
```

## Veelvoorkomende fouten

- **Koppelen op naam in plaats van `EmployeeID`**: Bij huwelijk of naamswijziging ontstaan dubbele accounts als je op `DisplayName` of `Surname` zoekt. Gebruik altijd het unieke personeelsnummer als koppelingsveld.
- **Geen veiligheidsdrempel bij lege of foutieve HR-export**: Als de HR-export door een databasefout alle medewerkers als `Terminated` markeert, schakelt een script zonder limiet de hele organisatie uit.
- **Geen controle op dubbele `SamAccountName`**: Twee medewerkers met dezelfde voorletter en achternaam veroorzaken een conflict; voeg in productie een teller of tweede voorletter toe bij botsingen.
- **Vergeten om sessies in Entra ID in te trekken bij Leavers**: Alleen `Disable-ADAccount` wacht op de volgende Entra Connect-sync (tot 30 minuten). Roep bij directe uitdiensttreding aanvullend `Revoke-MgUserSignInSession` aan.

## Controle achteraf

```powershell safe
# Voer eerst een proefrun uit met -WhatIf en verifieer daarna recente wijzigingen in AD
Get-ADUser -SearchBase 'OU=UitDienst,DC=contoso,DC=nl' -Filter { Enabled -eq $false } -Properties WhenChanged |
    Where-Object { $_.WhenChanged -gt (Get-Date).AddHours(-2) } |
    Select-Object SamAccountName, Enabled, WhenChanged
```

---
id: auto-win-gpo-backup-git-diff-tracking
title: GPO-wijzigingen exporteren en bijhouden met Git-diffs
category: automatisering
subcategory: Git en versiebeheer
description: Group Policy Objects geautomatiseerd exporteren naar XML en HTML en elke beleidsaanpassing met duidelijke diffs vastleggen in Git.
kind: script
platform: Windows Server / PowerShell / Git
difficulty: gemiddeld
tech: [PowerShell, Group Policy, Git, Windows Server]
tags: [GPO, Group Policy, Backup-GPO, Get-GPOReport, Git, diff, versiebeheer, auditing, PowerShell, automatisering]
wp: [B1-K2-W2, P2-K1-W2]
related: [powershell-gpo-inventaris-ongekoppeld-uitgeschakeld, geplande-taak-powershell, auto-win-ad-joiner-mover-leaver-pipeline]
status: practice
errorcodes: []
source: Microsoft Learn GroupPolicy PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/grouppolicy/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory houdt standaard geen leesbare versiegeschiedenis bij van wat er binnen een Group Policy Object (GPO) is gewijzigd. Door alle GPO's periodiek als genormaliseerde XML-rapporten naar een lokale Git-repository te exporteren en automatisch te committen, zie je met één `git diff` precies welke registerwaarde, firewallregel of beveiligingsinstelling wanneer is aangepast — en heb je direct een herstelbare back-up.

## Kernonderdelen en opties

| Onderdeel | Functie | Doel in deze workflow |
| --- | --- | --- |
| `Get-GPO -All` | Haalt alle GPO's in het domein op | Basis voor volledige dagelijkse inventarisatie |
| `Get-GPOReport -ReportType Xml` | Exporteert alle GPO-instellingen in gestructureerde XML | Ideaal voor leesbare regel-voor-regel `git diff` |
| `Backup-GPO` | Maakt een volledige herstelbare GPO-back-up (inclusief GUID/SYSVOL) | Noodzakelijk om een GPO via `Restore-GPO` terug te zetten |
| Normalisatie van `<ReadTime>` | Verwijdert de dynamische exporttijdstempel uit XML | Voorkomt loze Git-commits als er inhoudelijk niets is gewijzigd |
| `git status --porcelain` | Detecteert toegevoegde, gewijzigde of verwijderde GPO-bestanden | Zorgt dat alleen echte wijzigingen worden gecommit |

## Stappenplan en voorbeeldscript

Initialiseer eenmalig een Git-repository in `C:\Beheer\GPO-Repo` (`git init`) en plan het onderstaande script dagelijks of elk uur via Task Scheduler. Door de variabele `<ReadTime>`-tag uit de XML te strippen ontstaan alleen commits wanneer een GPO daadwerkelijk is gewijzigd, toegevoegd of verwijderd.

```powershell change
#Requires -Modules GroupPolicy
[CmdletBinding()]
param(
    [string]$RepoPad   = 'C:\Beheer\GPO-Repo',
    [string]$BackupPad = 'C:\Beheer\GPO-Backups'
)

$ErrorActionPreference = 'Stop'

$xmlMap = Join-Path $RepoPad 'xml'
New-Item -ItemType Directory -Path $xmlMap -Force | Out-Null
New-Item -ItemType Directory -Path $BackupPad -Force | Out-Null

# Verwijder oude XML-bestanden zodat verwijderde GPO's zichtbaar worden in git status
Get-ChildItem -Path $xmlMap -Filter '*.xml' | Remove-Item -Force

$gpos = Get-GPO -All | Sort-Object DisplayName

foreach ($gpo in $gpos) {
    # Bestandsnaam veilig maken voor Windows-bestandssysteem
    $veiligeNaam = ($gpo.DisplayName -replace '[\\/:*?"<>|]', '_')
    $xmlPad = Join-Path $xmlMap "$veiligeNaam.xml"

    [string]$xmlInhoud = Get-GPOReport -Guid $gpo.Id -ReportType Xml

    # Strip dynamische ReadTime om ruis in Git-diffs te voorkomen
    $xmlGenormaliseerd = $xmlInhoud -replace '<ReadTime>.*?</ReadTime>', '<ReadTime>NORMALIZED</ReadTime>'
    Set-Content -Path $xmlPad -Value $xmlGenormaliseerd -Encoding UTF8
}

Push-Location $RepoPad
try {
    $wijzigingen = git status --porcelain
    if (-not $wijzigingen) {
        Write-Output 'Geen GPO-wijzigingen gedetecteerd sinds de laatste run.'
        return
    }

    # Maak alleen een volledige herstelbare Backup-GPO wanneer er echt iets is gewijzigd
    $datumMap = Join-Path $BackupPad (Get-Date -Format 'yyyyMMdd-HHmm')
    New-Item -ItemType Directory -Path $datumMap -Force | Out-Null
    Backup-GPO -All -Path $datumMap | Out-Null

    git add xml/
    $bericht = "GPO-wijziging gedetecteerd ($(Get-Date -Format 'yyyy-MM-dd HH:mm')) - $($wijzigingen.Count) bestand(en)"
    git commit -m $bericht | Out-Null

    Write-Output "Commit aangemaakt: $bericht"
    git show --stat --oneline HEAD
}
finally {
    Pop-Location
}
```

## Voorbeeld

```text output
Commit aangemaakt: GPO-wijziging gedetecteerd (2026-12-09 21:00) - 1 bestand(en)
4f8c2a1 GPO-wijziging gedetecteerd (2026-12-09 21:00) - 1 bestand(en)
 xml/SEC-Windows-Firewall-Baseline.xml | 4 ++--
 1 file changed, 2 insertions(+), 2 deletions(-)
```

## Veelvoorkomende fouten

- **`<ReadTime>` niet verwijderen uit XML-exports**: Zonder normalisatie verandert elk XML-bestand bij elke run, waardoor Git iedere dag alle GPO's opnieuw commit en de geschiedenis onbruikbaar wordt.
- **Alleen XML-rapporten bewaren zonder `Backup-GPO`**: Een XML-rapport van `Get-GPOReport` is uitstekend voor diffs en auditing, maar kan niet rechtstreeks met `Restore-GPO` worden teruggezet. Combineer daarom altijd met `Backup-GPO`.
- **Geen Git-identiteit ingesteld voor het service-account**: Als `user.name` en `user.email` niet in de lokale repository zijn geconfigureerd (`git config user.name "GPO Audit Bot"`), mislukt `git commit` onder een geplande taak.
- **GPO-namen met ongeldige bestandstekens**: Namen met `:` of `/` veroorzaken fouten bij `Set-Content`; vervang deze tekens altijd voordat je het bestand wegschrijft.

## Controle achteraf

```powershell safe
# Bekijk de laatste 5 GPO-commits en toon de exacte inhoudelijke diff van de meest recente wijziging
git -C 'C:\Beheer\GPO-Repo' log -n 5 --oneline
git -C 'C:\Beheer\GPO-Repo' diff HEAD~1 HEAD -- xml/
```
