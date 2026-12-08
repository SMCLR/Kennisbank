---
id: windows-server-gpo-starter-gpos-standaardisatie
title: Starter GPO's inrichten voor standaardisatie van groepsbeleid
category: windows-server
subcategory: Groepsbeleid
description: Standaardiseer nieuwe Group Policy Objects met Starter GPO's zodat beheerders altijd vanuit een goedgekeurde basisconfiguratie werken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, GPO, GPMC, PowerShell]
tags: [starter gpo, groepsbeleid, group policy, standaardisatie, baseline, gpmc, sysvol, admx, sjabloon, powershell, new-gpo, active directory]
wp: [B1-K2-W1, B1-K2-W2]
related: [gpo-beheer-powershell, windows-server-gpo-logon-script-vs-gpo-preferences, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Starter GPO is een herbruikbaar sjabloon voor nieuwe Group Policy Objects (GPO's) in Active Directory. Door veelgebruikte beveiligings- en beheerinstellingen eenmalig in een Starter GPO vast te leggen, verklein je de kans op configuratiefouten en houd je beleidsinstellingen over afdelingen en werkstations consistent.

## Werking en beperkingen

Starter GPO's worden opgeslagen in de map `StarterGPOs` binnen SYSVOL en gerepliceerd naar alle domeincontrollers. Een belangrijk aandachtspunt is dat een Starter GPO uitsluitend **Administrative Templates** (`ADMX`/`ADML`) ondersteunt onder zowel *Computer Configuration* als *User Configuration*. Instellingen zoals Group Policy Preferences, Security Settings, scripts of software-installatie horen er niet in thuis en moeten na het aanmaken aan de definitieve GPO worden toegevoegd.

| Onderdeel | Starter GPO | Reguliere GPO | GPO Backup / Import |
| :--- | :--- | :--- | :--- |
| Doel | Sjabloon voor nieuwe GPO's | Actief beleid toepassen | Migratie of herstel |
| Ondersteunde instellingen | Alleen Administrative Templates | Alle GPO-extensies | Alle GPO-extensies |
| Direct aan OU te koppelen | Nee | Ja | Nee (eerst importeren) |
| Opslaglocatie | SYSVOL (`StarterGPOs`) | AD + SYSVOL (`Policies`) | Lokale of netwerkmap |

> [!VERIFIEER] Controleer op Windows Server 2022/2025 of de RSAT-module `GroupPolicy` is geinstalleerd en of de Central Store in SYSVOL actuele `ADMX`-bestanden bevat voordat je Starter GPO's aanmaakt.

## Starter GPO aanmaken en gebruiken

Initialiseer eerst de map *Starter GPOs* in de Group Policy Management Console (GPMC) als die nog niet bestaat (klik op **Starter GPOs** en kies **Create Starter GPOs Folder**). Maak vervolgens via PowerShell een Starter GPO aan en gebruik die als basis voor een nieuwe werkstation-GPO.

```powershell admin
# Controleer of de GroupPolicy-module beschikbaar is en maak een Starter GPO aan
Import-Module GroupPolicy

New-GPStarterGPO -Name "SGPO-Basis-Workstations" `
    -Comment "Standaard Administrative Templates voor domeinwerkstations"
```

Open daarna de Starter GPO in GPMC via rechtsklik en **Edit** om de gewenste Administrative Templates in te stellen (bijvoorbeeld Windows Update-beleid, aanmeldscherm en vergrendeling). Maak vervolgens een nieuwe reguliere GPO aan op basis van dit sjabloon en koppel die aan de juiste Organizational Unit (OU).

```powershell change
# Maak een nieuwe GPO vanuit het Starter GPO-sjabloon en koppel aan een OU
New-GPO -Name "GPO-Workstations-Verharding" `
    -StarterGpoName "SGPO-Basis-Workstations" `
    -Comment "Aangemaakt vanuit SGPO-Basis-Workstations"

New-GPLink -Name "GPO-Workstations-Verharding" `
    -Target "OU=Workstations,DC=contoso,DC=local" `
    -LinkEnabled Yes
```

Wijzigingen die je later aanbrengt in `SGPO-Basis-Workstations` werken **niet** automatisch door naar eerder gemaakte GPO's; het sjabloon wordt alleen bij het aanmaken gekopieerd.

## Voorbeeld

```text output
DisplayName      : GPO-Workstations-Verharding
DomainName       : contoso.local
Owner            : CONTOSO\Domain Admins
Id               : 4c91f2a8-7d3e-4b11-9e2a-81a0b6c4e120
GpoStatus        : AllSettingsEnabled
Description      : Aangemaakt vanuit SGPO-Basis-Workstations
CreationTime     : 12-6-2026 10:14:22
ModificationTime : 12-6-2026 10:14:23
```

## Veelvoorkomende fouten

- **Map Starter GPOs niet geinitialiseerd**: zonder de eenmalige actie *Create Starter GPOs Folder* in GPMC mislukt `New-GPStarterGPO` met een melding dat de container ontbreekt.
- **Verwachten dat GPP of Security Settings meekomen**: Starter GPO's bewaren alleen Administrative Templates; gebruik voor volledige baselines liever een geexporteerde GPO-backup met een migration table.
- **Aannemen dat latere aanpassingen doorwerken**: een Starter GPO is een kopieermoment, geen live overerving naar bestaande GPO's.
- **Ontbrekende delegatie**: gewone beheerders moeten leesrechten op de Starter GPO-container hebben om sjablonen te kunnen kiezen.

## Controle achteraf

Controleer of het sjabloon en de gekoppelde GPO correct zijn opgeslagen en exporteer een leesbaar rapport om de overgenomen instellingen te verifieren.

```powershell safe
Get-GPStarterGPO -All | Select-Object DisplayName, CreationTime, ModificationTime
Get-GPOReport -Name "GPO-Workstations-Verharding" -ReportType Html -Path "C:\Temp\GPO-Workstations-Verharding.html"
```

---
id: windows-server-gpo-logon-script-vs-gpo-preferences
title: Logon scripts versus Group Policy Preferences (GPP) kiezen
category: windows-server
subcategory: Groepsbeleid
description: Vergelijk klassieke logon scripts met Group Policy Preferences voor netwerkschijven, printers en registerinstellingen in Active Directory.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, GPO, GPP, PowerShell]
tags: [logon script, gpo preferences, gpp, item-level targeting, drive maps, netwerkschijf, groepsbeleid, active directory, achtergrondvernieuwing, crud, bat, powershell]
wp: [B1-K2-W1, B1-K2-W2]
related: [gpo-beheer-powershell, windows-server-gpo-starter-gpos-standaardisatie, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het inrichten van gebruikersomgevingen in Active Directory (zoals netwerkschijven, printers, snelkoppelingen en registerwaarden) moet je kiezen tussen traditionele logon scripts en Group Policy Preferences (GPP). Deze referentie helpt je de juiste methode te kiezen en veelgemaakte ontwerpfouten te voorkomen.

## Vergelijking logon scripts en GPP

Group Policy Preferences bieden een grafische, gestructureerde configuratie per onderdeel en werken zonder eigen scriptcode. Klassieke logon scripts (`.bat`, `.vbs`, `.ps1`) worden via *Windows Settings -> Scripts (Logon/Logoff)* uitgevoerd tijdens het aanmelden.

| Criterium | Logon script | Group Policy Preferences (GPP) |
| :--- | :--- | :--- |
| Beheer en leesbaarheid | Vereist scriptkennis en versiebeheer | Overzichtelijk zichtbaar in GPMC en GPO-rapporten |
| Achtergrondvernieuwing (`gpupdate`) | Alleen bij aanmelden | Past ook tijdens sessie automatisch aan |
| Doelgroepselectie | Eigen `if`-logica of groepschecks in code | Ingebouwde **Item-Level Targeting** (ILT) |
| Acties op objecten | Handmatig programmeren | Standaard `Create`, `Replace`, `Update`, `Delete` |
| Foutopsporing | Eigen logging inbouwen | Standaard meldingen in Windows Event Log |
| Complexe eigen logica | Zeer geschikt (API's, maatwerk) | Beperkt tot beschikbare GPP-extensies |

## CRUD-acties en Item-Level Targeting in GPP

Kies bij GPP altijd bewust de juiste actie, vooral bij **Drive Maps**:

- **Create**: maakt het item alleen aan als het nog niet bestaat; past bestaande instellingen niet aan.
- **Update** (meestal aanbevolen): maakt het item aan of werkt eigenschappen bij zonder het eerst te verwijderen.
- **Replace**: verwijdert het item en maakt het bij elke achtergrondvernieuwing opnieuw aan, waardoor open bestanden op netwerkschijven kunnen verbreken.
- **Delete**: verwijdert het item actief wanneer het nog aanwezig is.

Met **Item-Level Targeting** (tabblad *Common*) beperk je een GPP-item tot bijvoorbeeld een beveiligingsgroep, IP-subnet of OU, zonder losse GPO's per afdeling aan te maken.

> [!VERIFIEER] Windows-clients hebben standaard een *Configure Logon Script Delay* van 5 minuten voordat logon scripts starten na aanmelden. Controleer dit gedrag op Windows 10/11 en Windows Server 2022/2025 als directe uitvoering vereist is.

## Inspectie van scripts en GPP via PowerShell

Met een snelle inventarisatie in SYSVOL controleer je welke GPO's nog klassieke logon scripts of GPP-bestanden (`Drives.xml`) bevatten.

```powershell safe
# Inventariseer GPO's met een Drives.xml (GPP) of Logon-scriptmap in SYSVOL
$domain = (Get-ADDomain).DNSRoot
$sysvolPolicies = "\\$domain\SYSVOL\$domain\Policies"

Get-GPO -All | ForEach-Object {
    $gpoPath = Join-Path $sysvolPolicies "{$($_.Id)}"
    [PSCustomObject]@{
        GPO          = $_.DisplayName
        HeeftGppDrive = Test-Path (Join-Path $gpoPath "User\Preferences\Drives\Drives.xml")
        HeeftLogonScr = Test-Path (Join-Path $gpoPath "User\Scripts\Logon")
    }
} | Format-Table -AutoSize
```

## Voorbeeld

```text output
GPO                         HeeftGppDrive HeeftLogonScr
---                         ------------- -------------
Default Domain Policy               False         False
GPO-Afdeling-DriveMaps               True         False
GPO-Legacy-ERP-Logon                False          True
GPO-Workstations-Verharding         False         False
```

## Veelvoorkomende fouten

- **Actie `Replace` gebruiken bij Drive Maps**: tijdens elke `gpupdate` (elke 90-120 minuten) verdwijnt de netwerkschijf heel even, waardoor geopende Office-documenten foutmeldingen geven. Gebruik `Update`.
- **Verkeerde beveiligingscontext**: bij gebruikers-GPP's die netwerkshares benaderen moet onder *Common* de optie **Run in logged-on user's security context** aanstaan.
- **Trage aanmelding door zware ILT**: te veel LDAP- of WMI-queries in Item-Level Targeting vertragen het aanmelden merkbaar; geef de voorkeur aan beveiligingsgroepen.
- **Logon script en GPP door elkaar gebruiken**: het dubbel toewijzen van dezelfde schijfletter via zowel een `.bat`-script als GPP veroorzaakt onvoorspelbaar gedrag.

## Controle achteraf

Genereer op een testclient een Resultant Set of Policy (RSoP) en bekijk eventuele GPP-waarschuwingen in het Event Log.

```powershell safe
# Exporteer toegepaste GPO's en GPP-resultaten van de huidige gebruiker
gpresult /h "C:\Temp\rsop-gebruiker.html" /f
Get-WinEvent -LogName Application -MaxEvents 15 |
    Where-Object { $_.ProviderName -like "Group Policy*" } |
    Select-Object TimeCreated, ProviderName, Id, Message
```

---
id: windows-server-fsrm-opslagrapporten-automatisch-mailen
title: FSRM-opslagrapporten automatisch genereren en e-mailen
category: windows-server
subcategory: Bestandsdiensten
description: Configureer File Server Resource Manager (FSRM) om periodieke opslagrapporten in te plannen en automatisch via SMTP naar beheerders te verzenden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, FSRM, SMTP, PowerShell]
tags: [fsrm, file server resource manager, storage reports, opslagrapporten, smtp, e-mail, rapportage, dubbele bestanden, grote bestanden, fileserver, powershell, bestandsbeheer]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [windows-server-fsrm-quota-file-screening, fileserver-agdlp-smbshare, windows-server-smb-direct-rdma-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Storage Reports Management** in File Server Resource Manager (FSRM) krijg je automatisch periodiek inzicht in schijfgebruik op een Windows-fileserver. Door rapporten in te plannen en via SMTP te e-mailen, signaleer je tijdig grote bestanden, dubbele data en bijna volle quota zonder handmatig mappen te controleren.

## Belangrijkste rapporttypen in FSRM

FSRM kan meerdere rapporttypen combineren binnen een geplande taak en deze opslaan als HTML, CSV of XML (standaard in `C:\StorageReports\Scheduled`).

| Rapporttype (`ReportType`) | Wat het rapporteert | Aanbevolen frequentie |
| :--- | :--- | :--- |
| `DuplicateFiles` | Bestanden met identieke inhoud of naam en grootte | Maandelijks |
| `LargeFiles` | Bestanden groter dan een ingestelde drempelwaarde | Wekelijks |
| `LeastRecentlyAccessed` | Oude bestanden die lang niet zijn geopend | Maandelijks |
| `QuotaUsage` | Mappen die hun FSRM-quotalimiet naderen | Wekelijks |
| `FilesByOwner` | Opslagverbruik gegroepeerd per bestands-eigenaar | Wekelijks |

> [!VERIFIEER] FSRM ondersteunt standaard alleen anonieme SMTP-verzending over poort 25 zonder native SMTP AUTH of STARTTLS. Voor verzending naar Exchange Online of Microsoft 365 is daarom een interne SMTP-relay of connector vereist; controleer je mailomgeving en de beschikbaarheid van de module `FileServerResourceManager`.

## SMTP-instellingen configureren

Stel eerst de SMTP-relay, het standaard beheerdersadres en het afzenderadres in op de fileserver en verstuur een testmail.

```powershell admin
# Configureer FSRM e-mailinstellingen
Set-FsrmSetting `
    -SmtpServer "smtp-relay.contoso.local" `
    -AdminEmailAddress "beheer@contoso.local" `
    -FromEmailAddress "fsrm-fs01@contoso.local"

# Verstuur een testmail om de SMTP-koppeling te verifieren
Send-FsrmTestEmail -ToEmailAddress "beheer@contoso.local"
```

## Gepland opslagrapport aanmaken

Maak vervolgens een taakplanning met `New-FsrmScheduledTask` en koppel die aan `New-FsrmStorageReport`. In het voorbeeld wordt elke maandag om 07:00 uur een HTML- en CSV-rapport van `D:\Shares` verzonden.

```powershell change
# Plan een wekelijkse taak op maandag om 07:00 uur
$tijdstip = Get-Date -Hour 7 -Minute 0 -Second 0
$schema = New-FsrmScheduledTask -Time $tijdstip -Weekly @("Monday")

# Maak het geplande FSRM-opslagrapport aan en laat het e-mailen
New-FsrmStorageReport `
    -Name "Wekelijks-Opslagoverzicht-Shares" `
    -Namespace @("D:\Shares") `
    -ReportType @("LargeFiles", "QuotaUsage", "DuplicateFiles") `
    -ReportFormat @("Html", "Csv") `
    -MailTo "beheer@contoso.local" `
    -Schedule $schema `
    -LargeFileMinimum 250MB
```

## Voorbeeld

```text output
Name         : Wekelijks-Opslagoverzicht-Shares
Namespace    : {D:\Shares}
ReportType   : {LargeFiles, QuotaUsage, DuplicateFiles}
ReportFormat : {Html, Csv}
MailTo       : beheer@contoso.local
Interactive  : False
LastRun      : 06-12-2026 07:00:04
```

## Veelvoorkomende fouten

- **Testmail komt niet aan**: controleer of het IP-adres van de fileserver is toegestaan op de SMTP-relay en of uitgaande firewallregels poort 25 niet blokkeren.
- **Bijlage te groot voor mailserver**: bij grote shares met miljoenen bestanden overschrijdt een HTML-rapport soms de maximale bijlagegrootte; splits rapporten per map of beperk het aantal rapporttypen.
- **Volle C-schijf door rapportarchief**: FSRM bewaart historische rapporten standaard op `C:\StorageReports`; verplaats de opslaglocatie via `Set-FsrmSetting` of schoon oude rapporten periodiek op.
- **Ongeldig pad in `-Namespace`**: het pad moet lokaal op de server bestaan als NTFS- of ReFS-pad, niet als UNC-pad (`\\server\share`).

## Controle achteraf

Start het rapport eenmalig handmatig om zowel de generatie op schijf als de e-mailbezorging direct te testen.

```powershell safe
Start-FsrmStorageReport -Name "Wekelijks-Opslagoverzicht-Shares"
Get-FsrmStorageReport -Name "Wekelijks-Opslagoverzicht-Shares" |
    Select-Object Name, Namespace, MailTo, LastRun
Get-WinEvent -LogName Application -MaxEvents 10 |
    Where-Object { $_.ProviderName -eq "SRMSVC" } |
    Select-Object TimeCreated, Id, Message
```

---
id: windows-server-smb-direct-rdma-concept
title: SMB Direct en RDMA: concept, werking en vereisten
category: windows-server
subcategory: Bestandsdiensten
description: Begrijp hoe SMB Direct via RDMA netwerkverkeer direct tussen geheugenbuffers verplaatst voor hoge doorvoer en lage CPU-belasting op Windows Server.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, SMB 3.x, RDMA, SMB Direct, PowerShell]
tags: [smb direct, rdma, smb 3, roce, iwarp, infiniband, dcb, pfc, netwerkkaart, hyper-v, s2d, fileserver, lage latency]
wp: [B1-K2-W1, B1-K3-W1]
related: [fileserver-agdlp-smbshare, windows-server-fsrm-quota-file-screening, windows-server-fsrm-opslagrapporten-automatisch-mailen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne datacenter-omgevingen met 10, 25 of 100 Gbps netwerken vormt de reguliere TCP/IP-verwerking door de processor vaak een flessenhals bij intensief bestandsverkeer. **SMB Direct** lost dit op door SMB 3.x te combineren met **RDMA** (Remote Direct Memory Access), zodat servers met zeer hoge doorvoer, extreem lage latency en minimale CPU-belasting data kunnen uitwisselen.

## Hoe SMB Direct en RDMA werken

Bij standaard SMB over TCP/IP verwerkt de CPU elk netwerkpakket via de besturingssysteem-kernel en kopieert data meerdere keren tussen netwerk- en applicatiebuffers. Met RDMA communiceert een RDMA-geschikte netwerkkaart (RNIC) rechtstreeks met het geheugen van de andere server zonder tussenkomst van de CPU (kernel bypass).

SMB Direct is automatisch actief in Windows Server zodra zowel client als server over RDMA-compatibele netwerkadapters beschikken en **SMB Multichannel** is ingeschakeld. Typische toepassingen zijn:

- **Storage Spaces Direct (S2D)** voor intern cluster-opslagverkeer tussen nodes.
- **Hyper-V Live Migration over SMB** en opslag van VHDX-bestanden op een Scale-Out File Server (SOFS).
- **SQL Server** met databases gehost op SMB 3.x-shares.

## Vergelijking van RDMA-protocollen

Windows Server ondersteunt drie RDMA-implementaties met verschillende eisen aan het netwerk en de switches.

| RDMA-protocol | Onderliggend netwerk | Switch-eisen | Routeerbaar (Layer 3) | Typische inzet |
| :--- | :--- | :--- | :--- | :--- |
| **iWARP** | Ethernet + TCP | Geen speciale switch-configuratie | Ja | Eenvoudige uitrol over bestaande switches |
| **RoCE v2** | Ethernet + UDP | Vereist meestal DCB met PFC en ETS | Ja | Breed ingezet in datacenters (25/100 Gbps) |
| **InfiniBand** | Eigen fabric | Speciale InfiniBand-switches nodig | Via gateway | High-Performance Computing (HPC) |

> [!VERIFIEER] Controleer bij RoCE v2 de exacte Data Center Bridging (DCB)-, Priority Flow Control (PFC)- en QoS-vereisten van je NIC- en switchleverancier op Windows Server 2022/2025. Verwar SMB Direct niet met SMB over QUIC, dat juist bedoeld is voor versleutelde SMB-toegang over het internet (UDP 443).

## RDMA-status en SMB Direct controleren

Met PowerShell controleer je of netwerkadapters RDMA ondersteunen en of SMB deze daadwerkelijk herkent voor SMB Direct.

```powershell safe
# Controleer of RDMA op de netwerkadapters is ingeschakeld
Get-NetAdapterRdma | Select-Object Name, Enabled, OperationalState

# Controleer of de SMB-server en -client de interfaces als RDMA-capable herkennen
Get-SmbServerNetworkInterface | Select-Object InterfaceIndex, IpAddress, LinkSpeed, RdmaCapable
Get-SmbClientNetworkInterface | Select-Object InterfaceIndex, IpAddress, LinkSpeed, RdmaCapable
```

## Voorbeeld

```text output
InterfaceIndex IpAddress      LinkSpeed RdmaCapable
-------------- ---------      --------- -----------
            12 10.10.20.11    25 Gbps          True
            14 10.10.21.11    25 Gbps          True
             6 192.168.10.11   1 Gbps         False
```

## Veelvoorkomende fouten

- **Stilzwijgende terugval op regulier TCP/IP**: als SMB Direct niet tot stand komt (bijvoorbeeld door een driver- of switchfout), werkt SMB nog steeds over TCP/IP, maar met hoge CPU-belasting en lagere snelheid.
- **Ontbrekende DCB/PFC-afstemming bij RoCE v2**: zonder consistente Priority Flow Control en QoS op zowel host als switch treedt pakketverlies op en stort de RDMA-prestatie in.
- **SMB Multichannel uitgeschakeld**: SMB Direct vertrouwt op SMB Multichannel voor het ontdekken van RDMA-interfaces; uitschakelen blokkeert RDMA-gebruik.
- **Verouderde firmware of driver-mismatch**: RDMA vereist dat NIC-firmware en Windows-stuurprogramma op elkaar zijn afgestemd volgens de HCL van de fabrikant.

## Controle achteraf

Verifieer tijdens actieve bestandsoverdracht of een verbinding echt RDMA gebruikt en of de RDMA-prestatiemeters verkeer registreren.

```powershell safe
# Controleer actieve SMB-verbindingen op RDMA-gebruik
Get-SmbMultichannelConnection | Select-Object ServerName, ClientIpAddress, ServerIpAddress, Selected, ClientRdmaCapable, ServerRdmaCapable

# Lees actueel RDMA-verkeer uit via Performance Counters
Get-Counter "\RDMA Activity(*)\RDMA Outbound Bytes/sec" -SampleInterval 2 -MaxSamples 3
```

---
id: windows-server-iis-url-rewrite-http-naar-https
title: HTTP automatisch omleiden naar HTTPS met IIS URL Rewrite
category: windows-server
subcategory: Webservers
description: Stel met de IIS URL Rewrite-module een permanente 301-omleiding in van HTTP naar HTTPS in web.config inclusief validatie van bindings en headers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, IIS, URL Rewrite, HTTPS, PowerShell]
tags: [iis, url rewrite, http naar https, redirect, 301, web.config, ssl, tls, bindings, hsts, webserver, powershell]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [iis-website-installeren-beheren, windows-server-gpo-starter-gpos-standaardisatie, windows-server-smb-direct-rdma-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers typen vaak een domeinnaam zonder `https://` in hun browser. Als je in IIS alleen **Require SSL** aanzet, krijgen bezoekers op poort 80 een foutmelding (`HTTP 403.4 Forbidden`). Met de **IIS URL Rewrite-module** leid je elk onversleuteld HTTP-verzoek automatisch en permanent (HTTP 301) om naar HTTPS met behoud van pad en query string.

## Vereisten en keuze van redirect-statuscode

Zorg voordat je de regel toevoegt dat de website zowel een **HTTP-binding (poort 80)** als een werkende **HTTPS-binding (poort 443)** met geldig TLS-certificaat heeft, en dat de **IIS URL Rewrite Module 2.1** is geinstalleerd.

| Redirect-type in IIS | HTTP-code | Browser-caching | Behoudt HTTP-methode (POST) | Gebruik voor HTTP naar HTTPS |
| :--- | :--- | :--- | :--- | :--- |
| `Permanent` | `301` | Ja (blijvend) | Kan naar GET wijzigen | Standaardkeuze voor websites |
| `Found` | `302` | Nee | Kan naar GET wijzigen | Alleen tijdelijke tests |
| `Temporary` | `307` | Nee | Ja | Tijdelijke API-omleiding |
| `PermanentRedirect` | `308` | Ja (blijvend) | Ja | API's waar POST behouden blijft |

> [!VERIFIEER] De IIS URL Rewrite Module 2.1 is geen standaard Windows Server-feature en moet apart worden geinstalleerd. Controleer na een schone installatie of het pictogram **URL Rewrite** zichtbaar is in IIS Manager, en overweeg daarnaast de ingebouwde HSTS-instelling in IIS 10.0 op Windows Server 2022/2025.

## Omleidingsregel toevoegen in web.config

Voeg onderstaande `<rewrite>`-sectie toe binnen `<system.webServer>` in het bestand `web.config` van de website (of maak dezelfde regel aan via de grafische interface van **URL Rewrite** in IIS Manager).

```xml change
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="HTTP naar HTTPS omleiden" stopProcessing="true">
          <match url="(.*)" />
          <conditions>
            <add input="{HTTPS}" pattern="^OFF$" ignoreCase="true" />
          </conditions>
          <action type="Redirect"
                  url="https://{HTTP_HOST}/{R:1}"
                  appendQueryString="true"
                  redirectType="Permanent" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

De voorwaarde `{HTTPS}` met patroon `^OFF$` zorgt ervoor dat alleen onversleutelde verzoeken worden geraakt. Via `{R:1}` en `appendQueryString="true"` blijven zowel het pad als eventuele URL-parameters intact.

## Bindings en omleiding testen via PowerShell

Controleer eerst of poort 80 en poort 443 actief zijn en test daarna het HTTP-antwoord zonder automatisch de redirect te volgen.

```powershell safe
# Controleer de bindings van de website in IIS
Import-Module WebAdministration
Get-WebBinding -Name "Intranet" | Select-Object protocol, bindingInformation, sslFlags

# Test het HTTP 301-antwoord en de Location-header zonder automatisch door te sturen
try {
    Invoke-WebRequest -Uri "http://intranet.contoso.local/rapporten?jaar=2026" `
        -MaximumRedirection 0 -ErrorAction Stop
} catch {
    $resp = $_.Exception.Response
    [PSCustomObject]@{
        StatusCode = [int]$resp.StatusCode
        Location   = $resp.Headers["Location"]
    }
}
```

## Voorbeeld

```text output
StatusCode Location
---------- --------
       301 https://intranet.contoso.local/rapporten?jaar=2026
```

## Veelvoorkomende fouten

- **HTTP 500.19 Internal Server Error na bewerken `web.config`**: de IIS URL Rewrite-module is niet geinstalleerd of de XML-structuur in `web.config` bevat een syntaxisfout.
- **HTTP 403.4 Forbidden in plaats van omleiding**: onder *SSL Settings* staat **Require SSL** aangevinkt; IIS blokkeert het HTTP-verzoek dan voordat URL Rewrite kan draaien. Zet *Require SSL* uit wanneer URL Rewrite de omleiding verzorgt.
- **Oneindige redirect-lus achter een reverse proxy**: als een load balancer TLS beeindigt en HTTP doorstuurt naar IIS, blijft `{HTTPS}` gelijk aan `OFF`. Controleer in dat geval de header `{HTTP_X_FORWARDED_PROTO}` in plaats van `{HTTPS}`.
- **Verloren URL-parameters**: wanneer `appendQueryString="false"` staat ingesteld, verdwijnen query-parameters na de omleiding.

## Controle achteraf

Test zowel een hoofdpagina als een diepere URL met parameters via HTTP en controleer in de browser (of met `Invoke-WebRequest`) dat direct `HTTP 301` naar `https://` volgt zonder certificaatwaarschuwing.

```powershell safe
# Controleer of de website via HTTPS een HTTP 200 teruggeeft
(Invoke-WebRequest -Uri "https://intranet.contoso.local/" -UseBasicParsing).StatusCode
```
