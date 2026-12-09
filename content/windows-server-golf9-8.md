---
id: wsrv-rds-licensing-per-user-per-device
title: RDS Licensing Server inrichten, CAL's (Per User vs Per Device) toewijzen en rapporteren
category: windows-server
subcategory: Remote Desktop Services
description: Richt de RD Licensing-rol in, kies tussen Per User en Per Device CAL's en genereer licentierapporten met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, Active Directory]
tags: [rds, licensing, cal, per user, per device, rd licensing, active directory, powershell, licenties, windows server]
wp: [B1-K2-W1, P2-K1-W2]
related: [rds-rollen-licenties-concept, windows-server-rds-gateway-connection-broker, windows-server-remoteapp-sessiehost-collectie, wsrv-rds-event-logs-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke Remote Desktop Services-omgeving (RDS) heeft na de standaard proefperiode van 120 dagen een geactiveerde RD Licensing Server met geldige Client Access Licenses (RDS CAL's) nodig. Zonder juiste licentieconfiguratie weigeren RD Session Hosts nieuwe gebruikerssessies zodra de proefperiode verstrijkt.

Bij de inrichting kies je tussen twee licentiemodellen: **Per User** (gekoppeld aan een Active Directory-gebruiker) of **Per Device** (gekoppeld aan een eindapparaat via een lokaal opgeslagen token). Per User-licenties zijn flexibeler wanneer medewerkers vanaf meerdere apparaten werken, terwijl Per Device voordeliger is in ploegendiensten met gedeelde werkstations.

| Kenmerk | Per User CAL | Per Device CAL |
| --- | --- | --- |
| Koppeling | Active Directory-gebruikersaccount | Fysiek of virtueel clientapparaat |
| Harde afdwinging door server | Nee (over-allocatie wordt gelogd) | Ja (na tijdelijke 90-dagenlicentie) |
| Active Directory vereist | Ja (domeinomgeving verplicht) | Nee (werkt ook in werkgroep) |
| Rapportage in RD Licensing Manager | Via Per User CAL-rapport | Automatisch zichtbaar per apparaat |
| Beste inzetscenario | Medewerkers met laptop, tablet en thuiswerkplek | Kiosks, balie-pc's of ploegendienst |

## Stappenplan

Installeer eerst de RD Licensing-rol en de bijbehorende beheertools op de beoogde licentieserver (bijvoorbeeld `SRV-LIC01.contoso.local`) en controleer of de server lid is van de Active Directory-groep `Terminal Server License Servers`.

```powershell change admin
# Installeer de RD Licensing-rol en diagnose-interface
Install-WindowsFeature -Name RDS-Licensing, RSAT-RDS-Licensing-Diagnosis-UI -IncludeManagementTools

# Voeg het computeraccount toe aan de AD-groep voor het bijwerken van gebruikersattributen
Import-Module ActiveDirectory
Add-ADGroupMember -Identity "Terminal Server License Servers" -Members "SRV-LIC01$"
```

Activeer de RD Licensing Server vervolgens in **RD Licensing Manager** (`licmgr.exe`) via internet, webbrowser of telefoon en installeer je aangekochte RDS CAL-sleutelpakketten. Koppel daarna de licentieserver en de licentiemodus aan de RDS-implementatie via de RD Connection Broker.

```powershell change admin
Import-Module RemoteDesktop

# Configureer de licentieserver en licentiemodus voor de volledige RDS-deployment
Set-RDLicenseConfiguration -LicenseServer "SRV-LIC01.contoso.local" `
    -Mode PerUser `
    -ConnectionBroker "SRV-RDCB01.contoso.local" `
    -Force
```

Inspecteer vervolgens de geinstalleerde CAL-sleutelpakketten en de uitgegeven licenties via CIM/WMI om het verbruik te rapporteren.

```powershell safe
# Overzicht van geinstalleerde CAL-pakketten en beschikbaarheid
Get-CimInstance -Namespace "root\cimv2" -ClassName Win32_TSLicenseKeyPack |
    Select-Object KeyPackId, ProductVersion, TypeAndModel, TotalLicenses, IssuedLicenses, AvailableLicenses

# Lijst van uitgegeven licenties exporteren naar CSV voor audit
Get-CimInstance -Namespace "root\cimv2" -ClassName Win32_TSIssuedLicense |
    Select-Object sIssuedToUser, sIssuedToComputer, IssueDate, ExpirationDate, LicenseStatus |
    Export-Csv -Path "C:\Reports\RDS-CAL-Overzicht.csv" -NoTypeInformation -Encoding UTF8
```

## Voorbeeld

Onderstaande uitvoer op `SRV-LIC01.contoso.local` toont de geconfigureerde licentiemodus en de status van een geinstalleerd Per User CAL-pakket voor Windows Server 2022.

```text output
PS C:\> Get-RDLicenseConfiguration -ConnectionBroker "SRV-RDCB01.contoso.local"

Mode    LicenseServer
----    -------------
PerUser {SRV-LIC01.contoso.local}

PS C:\> Get-CimInstance -ClassName Win32_TSLicenseKeyPack | Format-Table KeyPackId, ProductVersion, TotalLicenses, IssuedLicenses, AvailableLicenses -AutoSize

KeyPackId ProductVersion       TotalLicenses IssuedLicenses AvailableLicenses
--------- --------------       ------------- -------------- -----------------
        1 Windows Server 2022            100             64                36
```

## Veelvoorkomende fouten

- **Licentieserver niet in `Terminal Server License Servers`:** Bij Per User CAL's kan de licentieserver het attribuut `msTSExpireDate` op gebruikersobjecten niet bijwerken. Voeg het computeraccount toe aan de AD-groep en herstart de service `TermServLicensing`.
- **Verkeerde CAL-versie voor het doelbesturingssysteem:** Windows Server 2022 CAL's werken niet voor een Windows Server 2025 RD Session Host. RDS CAL's zijn alleen achterwaarts compatibel (een nieuwere CAL dekt oudere Session Hosts, niet andersom).
- **Conflicterende GPO-instellingen overschrijven de brokerconfiguratie:** Wanneer via Group Policy een oude licentieserver of andere modus (`PerDevice` in plaats van `PerUser`) wordt afgedwongen op de Session Hosts, ontstaan er waarschuwingen in **RD Licensing Diagnoser**. Controleer `Computer Configuration\Policies\Administrative Templates\Windows Components\Remote Desktop Services\Remote Desktop Session Host\Licensing`.
- **Proefperiode verlopen zonder melding vooraf:** Controleer tijdig het resterende aantal dagen via `Win32_TerminalServiceSetting` of Event ID `1128`/`1130` in het systeemlogboek.

## Controle achteraf

Verifieer dat de RD Connection Broker de juiste licentieserver meldt, dat de service actief is en dat de RD Session Host poort 135 (RPC) richting de licentieserver kan bereiken.

```powershell safe
Get-RDLicenseConfiguration -ConnectionBroker "SRV-RDCB01.contoso.local"
Get-Service -Name TermServLicensing -ComputerName "SRV-LIC01.contoso.local"
Test-NetConnection -ComputerName "SRV-LIC01.contoso.local" -Port 135
```

Controleer in de uitvoer dat `Mode` overeenkomt met je aangeschafte CAL-type, `TermServLicensing` op `Running` staat en `TcpTestSucceeded` de waarde `True` geeft. Open daarnaast op een Session Host `lsdiag.msc` (RD Licensing Diagnoser) om te bevestigen dat er 0 licentiewaarschuwingen zijn.
---
id: wsrv-rds-ha-connection-broker-sql
title: High Availability voor RD Connection Broker met SQL Server configureren
category: windows-server
subcategory: Remote Desktop Services
description: Configureer een hoogbeschikbare RD Connection Broker-farm met een SQL Server-database en DNS Round Robin.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Remote Desktop Services, SQL Server, DNS]
tags: [rds, connection broker, high availability, sql server, dns round robin, failover, odbc, powershell, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [windows-server-rds-gateway-connection-broker, wsrv-rds-rd-web-access-certificaten, wsrv-rds-broker-farm-load-balancing, windows-server-remoteapp-sessiehost-collectie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een standaard RDS-implementatie draait de RD Connection Broker op een enkele server met een lokale Windows Internal Database (WID). Valt deze server uit, dan kunnen gebruikers geen nieuwe sessies starten en niet meer opnieuw verbinden met bestaande verbroken sessies.

Door High Availability (HA) te configureren verplaats je de brokerdatabase naar een centrale SQL Server (bij voorkeur met Always On Availability Group of Failover Cluster Instance) en voeg je een tweede RD Connection Broker toe. Via een gedeelde Client Access Name in DNS (DNS Round Robin of een load balancer) wordt verkeer over beide brokers verdeeld.

| Onderdeel | Standaard (Single Broker) | High Availability (HA Broker) |
| --- | --- | --- |
| Database-engine | Windows Internal Database (WID) | Microsoft SQL Server (Standard/Enterprise) |
| Aantal Connection Brokers | 1 server | 2 of meer servers (Active/Active) |
| Clienttoegang | Hostnaam van enkele broker | DNS Round Robin naam of Hardware/NLB Load Balancer |
| Rechten op SQL Server | Niet van toepassing | AD-beveiligingsgroep van brokers met `dbcreator` tijdens setup |
| Onderhoud zonder downtime | Nee | Ja, per broker patchen en herstarten |

## Stappenplan

Controleer eerst op beide toekomstige Connection Brokers (`SRV-RDCB01` en `SRV-RDCB02`) welke SQL ODBC-driver is geinstalleerd en of poort 1433 naar de SQL Server bereikbaar is. Zorg vooraf dat een AD-groep (bijvoorbeeld `GRP-RDS-Brokers`) met beide computeraccounts rechten heeft op SQL Server (`dbcreator` tijdens de aanmaak, daarna `db_owner` op de nieuwe database).

```powershell safe
# Controleer beschikbare SQL ODBC-drivers op de Connection Broker
Get-OdbcDriver | Where-Object { $_.Name -like "*SQL*" } | Select-Object Name, Platform

# Test SQL-connectiviteit vanaf de primaire Connection Broker
Test-NetConnection -ComputerName "SRV-SQL01.contoso.local" -Port 1433
```

Maak in DNS twee A-records aan met dezelfde Client Access Name (`rdcb-ha.contoso.local`) die elk naar een van de twee brokers verwijzen (DNS Round Robin).

```powershell change admin
# Maak DNS Round Robin A-records aan op de DNS-server
Add-DnsServerResourceRecordA -ZoneName "contoso.local" -Name "rdcb-ha" -IPv4Address "10.10.20.21"
Add-DnsServerResourceRecordA -ZoneName "contoso.local" -Name "rdcb-ha" -IPv4Address "10.10.20.22"
```

Activeer nu High Availability op de primaire RD Connection Broker. De cmdlet `Set-RDConnectionBrokerHighAvailability` maakt de database `RDCB_HA` automatisch aan op SQL Server en migreert de bestaande configuratie vanuit WID.

```powershell change admin
Import-Module RemoteDesktop

$connString = "DRIVER=ODBC Driver 17 for SQL Server;SERVER=SRV-SQL01.contoso.local;Trusted_Connection=Yes;APP=Remote Desktop Services Connection Broker;DATABASE=RDCB_HA"

Set-RDConnectionBrokerHighAvailability -ConnectionBroker "SRV-RDCB01.contoso.local" `
    -DatabaseConnectionString $connString `
    -ClientAccessName "rdcb-ha.contoso.local"
```

Voeg daarna de tweede server toe als extra RD Connection Broker aan de implementatie.

```powershell change admin
Add-RDServer -Server "SRV-RDCB02.contoso.local" `
    -Role RDS-CONNECTION-BROKER `
    -ConnectionBroker "SRV-RDCB01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer toont een geslaagde controle van de HA-status en de lijst met geregistreerde RDS-servers nadat `SRV-RDCB02` is toegevoegd.

```text output
PS C:\> Get-RDConnectionBrokerHighAvailability -ConnectionBroker "SRV-RDCB01.contoso.local"

ActiveManagementServer   : SRV-RDCB01.contoso.local
ClientAccessName         : rdcb-ha.contoso.local
ConnectionBroker         : {SRV-RDCB01.contoso.local, SRV-RDCB02.contoso.local}
DatabaseConnectionString : DRIVER=ODBC Driver 17 for SQL Server;SERVER=SRV-SQL01.contoso.local;Trusted_Connection=Yes;APP=Remote Desktop Services Connection Broker;DATABASE=RDCB_HA

PS C:\> Get-RDServer -ConnectionBroker "SRV-RDCB01.contoso.local" | Where-Object { $_.Roles -contains "RDS-CONNECTION-BROKER" }

Server                   Roles
------                   -----
SRV-RDCB01.contoso.local {RDS-CONNECTION-BROKER}
SRV-RDCB02.contoso.local {RDS-CONNECTION-BROKER}
```

## Veelvoorkomende fouten

- **Ontbrekende SQL ODBC-driver op de tweede broker:** Beide brokers gebruiken dezelfde `DatabaseConnectionString`. Als `ODBC Driver 17 for SQL Server` alleen op `SRV-RDCB01` staat, mislukt `Add-RDServer` voor `SRV-RDCB02` met een databaseverbindingsfout.
- **Computeraccount van broker niet in de juiste SQL-login:** SQL Server-authenticatie verloopt via Windows Integrated Authentication (`Trusted_Connection=Yes`) onder het computeraccount (`CONTOSO\SRV-RDCB01$`). Herstart de server na het toevoegen aan een nieuwe AD-groep zodat het Kerberos-ticket de nieuwe groeps-SID bevat.
- **Certificaat komt niet overeen met de Client Access Name:** Na het instellen van `rdcb-ha.contoso.local` moet het RD Connection Broker-certificaat deze FQDN als Subject of SAN bevatten, anders krijgen gebruikers certificaatwaarschuwingen.
- **Active Management Server niet verplaatst voor onderhoud:** Hoewel beide brokers actief verbindingen afhandelen, voert slechts een server beheertaken uit. Verplaats deze rol vooraf bij onderhoud met `Set-RDActiveManagementServer -ManagementServer "SRV-RDCB02.contoso.local"`.

## Controle achteraf

Controleer de HA-configuratie, de DNS-resolutie van de Client Access Name en test het verplaatsen van de Active Management Server.

```powershell safe
Get-RDConnectionBrokerHighAvailability -ConnectionBroker "SRV-RDCB01.contoso.local"
Resolve-DnsName -Name "rdcb-ha.contoso.local" -Type A
Get-Service -Name tssdis -ComputerName "SRV-RDCB01.contoso.local", "SRV-RDCB02.contoso.local"
```

Controleer dat beide brokers in `ConnectionBroker` staan vermeld, dat `Resolve-DnsName` beide IP-adressen teruggeeft en dat de service `tssdis` (Remote Desktop Connection Broker) op beide servers de status `Running` heeft.
---
id: wsrv-rds-rd-web-access-certificaten
title: RDS-certificaten (RD Gateway, Web Access, Broker, Publishing) vernieuwen en binden
category: windows-server
subcategory: Remote Desktop Services
description: Vernieuw en koppel SSL/TLS-certificaten veilig voor alle vier de RDS-rollen met PowerShell zonder gebruikerswaarschuwingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, PKI, IIS]
tags: [rds, certificaten, ssl, tls, rd gateway, rd web access, rd publishing, connection broker, pfx, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-rd-gateway-concept-inrichten, windows-server-rds-gateway-connection-broker, wsrv-rds-ha-connection-broker-sql, wsrv-rds-event-logs-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Remote Desktop Services gebruikt X.509-certificaten voor versleuteling, identiteitsverificatie en Single Sign-On. Wanneer een certificaat verloopt op RD Web Access, RD Gateway of de RD Connection Broker, krijgen gebruikers blokkerende beveiligingswaarschuwingen of kunnen zij helemaal geen RemoteApp- of bureaubladsessie meer starten.

RDS onderscheidt vier certificaatrollen die je centraal via de RD Connection Broker beheert met `Set-RDCertificate`. Door een publiek vertrouwd wildcard- of SAN-certificaat (met zowel de externe URL als de interne FQDN's) als PFX-bestand te importeren, houd je alle rollen consistent en voorkom je handmatige IIS-fouten.

| RDS Certificaatrol (`-Role`) | Functie binnen RDS | Typische FQDN / SAN-naam |
| --- | --- | --- |
| `RDRedirector` | Authenticeert de Connection Broker voor SSO en routering | `rdcb-ha.contoso.local` of `rds.contoso.nl` |
| `RDPublishing` | Ondertekent `.rdp`-bestanden en RemoteApp-feeds | `rds.contoso.nl` |
| `RDWebAccess` | Beveiligt de HTTPS-portal (IIS) op RD Web Access | `rds.contoso.nl` |
| `RDGateway` | Versleutelt HTTPS/UDP-tunnels van externe clients | `rds.contoso.nl` |

## Stappenplan

Controleer eerst de huidige certificaten, verloopdata en status per RDS-rol via de RD Connection Broker.

```powershell safe
Import-Module RemoteDesktop
Get-RDCertificate -ConnectionBroker "SRV-RDCB01.contoso.local" |
    Select-Object Role, Level, Subject, ExpiresOn, Thumbprint
```

Vraag daarna het wachtwoord van het nieuwe `.pfx`-bestand veilig op (zonder wachtwoorden in platte tekst in een script te zetten) en rol het nieuwe certificaat uit over alle vier de RDS-rollen. Zorg dat het PFX-bestand op een pad staat dat vanaf de Connection Broker bereikbaar is.

```powershell change admin
Import-Module RemoteDesktop

$pfxPad = "C:\Certs\rds-contoso-2026.pfx"
$pfxWachtwoord = Read-Host -Prompt "Voer het PFX-wachtwoord in" -AsSecureString
$broker = "SRV-RDCB01.contoso.local"

$rollen = @("RDRedirector", "RDPublishing", "RDWebAccess", "RDGateway")

foreach ($rol in $rollen) {
    Set-RDCertificate -Role $rol `
        -ImportPath $pfxPad `
        -Password $pfxWachtwoord `
        -ConnectionBroker $broker `
        -Force
}
```

Herstart indien nodig de RD Gateway-service op de Gateway-server zodat actieve TLS-luisteraars direct het vernieuwde certificaat presenteren. Verwijder na controle het tijdelijke `.pfx`-bestand van de schijf.

```powershell change admin
Invoke-Command -ComputerName "SRV-RDGW01.contoso.local" -ScriptBlock {
    Restart-Service -Name TSGateway -Force
}
```

## Voorbeeld

Onderstaande uitvoer toont de status van de vier RDS-certificaatrollen na een geslaagde vernieuwing op `SRV-RDCB01.contoso.local`.

```text output
PS C:\> Get-RDCertificate -ConnectionBroker "SRV-RDCB01.contoso.local" | Format-Table Role, Level, Subject, ExpiresOn -AutoSize

Role         Level   Subject             ExpiresOn
----         -----   -------             ---------
RDRedirector Trusted CN=rds.contoso.nl   15-12-2027 23:59:59
RDPublishing Trusted CN=rds.contoso.nl   15-12-2027 23:59:59
RDWebAccess  Trusted CN=rds.contoso.nl   15-12-2027 23:59:59
RDGateway    Trusted CN=rds.contoso.nl   15-12-2027 23:59:59
```

## Veelvoorkomende fouten

- **Ontbrekende tussenliggende (Intermediate) CA-certificaten:** Als het PFX-bestand niet de volledige certificaatketen bevat, blijft `Level` op `NotTrusted` staan of weigeren externe clients de RD Gateway-verbinding. Exporteer de PFX altijd inclusief de volledige keten.
- **IIS-binding op RD Web Access niet bijgewerkt bij extra websites:** `Set-RDCertificate` werkt standaard de `Default Web Site` bij. Als RD Web Access op een aangepaste IIS-site of extra hostnaam draait, controleer dan de HTTPS-binding met `Get-WebBinding`.
- **Geen privé-sleutel of verkeerde Cryptographic Provider (KSP vs CSP):** Oudere RDS-componenten verwachten soms een exporteerbare sleutel of ondersteunde algoritmen (RSA 2048/4096 met SHA-256). Test het PFX-bestand vooraf op geldigheid met `Get-PfxData`.
- **Vergeten van de RD Session Host zelf:** De vier RDS-rollen dekken Broker, Web, Publishing en Gateway, maar directe RDP-verbindingen naar een Session Host gebruiken het computer-certificaat in `LocalMachine\My` (vaak automatisch uitgerold via AD CS auto-enrollment).

## Controle achteraf

Verifieer dat alle vier de rollen de nieuwe `Thumbprint` en status `Trusted` tonen en controleer de actieve HTTPS-binding op de RD Web Access-server.

```powershell safe
Get-RDCertificate -ConnectionBroker "SRV-RDCB01.contoso.local" |
    Select-Object Role, Level, Thumbprint, ExpiresOn

Invoke-Command -ComputerName "SRV-RDWA01.contoso.local" -ScriptBlock {
    Import-Module WebAdministration
    Get-WebBinding -Name "Default Web Site" -Protocol https |
        Select-Object bindingInformation, certificateHash
}
```

Controleer in de uitvoer dat `Level` voor elke rol op `Trusted` staat en dat `certificateHash` in IIS exact overeenkomt met de `Thumbprint` uit `Get-RDCertificate`.
---
id: wsrv-rds-device-clipboard-redirection-gpo
title: RDS-omleiding van klembord, schijven en printers beperken via GPO
category: windows-server
subcategory: Remote Desktop Services
description: Beperk omleiding van klembord, lokale schijven, printers en USB-apparaten in RDS-sessies via Group Policy en collectie-instellingen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, Group Policy]
tags: [rds, gpo, group policy, clipboard, redirection, klembord, printers, schijven, security, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [gpo-beheer-powershell, windows-server-rds-session-host-gebruikerslimieten-timeouts, windows-server-remoteapp-sessiehost-collectie, wsrv-rds-event-logs-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard kunnen gebruikers in een RDS-sessie hun lokale schijven, klembord, printers en Plug and Play-apparaten meenemen naar de server. In gereguleerde omgevingen of bij externe toegang via RD Gateway vormt dit een groot risico op datalekken en verspreiding van malware vanaf onbeheerde thuiswerkplekken.

Je kunt apparaatomleiding op twee niveaus beperken: op **RDS-collectieniveau** (voor specifieke gebruikersgroepen of collecties) en via **Group Policy (GPO)** op de OU van de RD Session Hosts. GPO-instellingen onder `Computer Configuration` overschrijven collectie-instellingen en zorgen voor een eenduidige, controleerbare beveiligingsbaseline.

| Registerwaarde (`Terminal Services` Policy) | Waarde `1` | Functie |
| --- | --- | --- |
| `fDisableClip` | Uitgeschakeld | Blokkeert klembordomleiding (kopieren/plakken tussen client en sessie) |
| `fDisableCdm` | Uitgeschakeld | Blokkeert omleiding van lokale client-schijven (`\\tsclient\C`) |
| `fDisableCpm` | Uitgeschakeld | Blokkeert omleiding van lokale client-printers |
| `fDisablePNPRedir` | Uitgeschakeld | Blokkeert omleiding van ondersteunde Plug and Play-apparaten (USB/camera) |
| `fDisableCcm` | Uitgeschakeld | Blokkeert omleiding van COM-poorten |

## Stappenplan

Controleer eerst welke omleidingsopties momenteel actief zijn op je RDS-sessiecollectie.

```powershell safe
Import-Module RemoteDesktop
Get-RDSessionCollectionConfiguration -CollectionName "Kantoor-Desktops" `
    -Client `
    -ConnectionBroker "SRV-RDCB01.contoso.local"
```

Maak daarna een nieuwe GPO aan voor de RD Session Hosts, stel de gewenste beperkingen in onder het officiële Terminal Services-beleidspad en koppel de GPO aan de OU met RD Session Hosts. In onderstaand voorbeeld blokkeren we schijf-, klembord- en Plug and Play-omleiding, terwijl printers via een eigen beheerbeleid toegestaan blijven.

```powershell change admin
Import-Module GroupPolicy

$gpoNaam = "RDS-SessionHost-DeviceRedirection-Hardening"
$ouPad = "OU=RDS-SessionHosts,OU=Servers,DC=contoso,DC=local"
$regPad = "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services"

# GPO aanmaken (indien nog niet aanwezig)
if (-not (Get-GPO -Name $gpoNaam -ErrorAction SilentlyContinue)) {
    New-GPO -Name $gpoNaam -Comment "Beperkt client-omleiding op RD Session Hosts" | Out-Null
}

# Klembord-, schijf- en PnP-omleiding blokkeren (1 = Disabled)
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "fDisableClip" -Type DWord -Value 1 | Out-Null
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "fDisableCdm" -Type DWord -Value 1 | Out-Null
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "fDisablePNPRedir" -Type DWord -Value 1 | Out-Null
Set-GPRegistryValue -Name $gpoNaam -Key $regPad -ValueName "fDisableCcm" -Type DWord -Value 1 | Out-Null

# GPO koppelen aan de Session Host OU
New-GPLink -Name $gpoNaam -Target $ouPad -LinkEnabled Yes -ErrorAction SilentlyContinue | Out-Null
```

Werk het beleid direct bij op de RD Session Hosts zodat nieuwe sessies de beperkingen meteen toepassen.

```powershell change admin
Invoke-Command -ComputerName "SRV-RDSH01.contoso.local", "SRV-RDSH02.contoso.local" -ScriptBlock {
    gpupdate /force
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-RDSH01.contoso.local` toont de toegepaste registerwaarden na het verwerken van de nieuwe GPO.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" | Select-Object fDisableClip, fDisableCdm, fDisablePNPRedir, fDisableCcm

fDisableClip fDisableCdm fDisablePNPRedir fDisableCcm
------------ ----------- ---------------- -----------
           1           1                1           1
```

## Veelvoorkomende fouten

- **Verwachten dat bestaande sessies direct worden beperkt:** Wijzigingen in apparaatomleiding gelden pas nadat een gebruiker zich opnieuw aanmeldt (nieuwe sessie) of opnieuw verbindt. Lopende sessies behouden soms eerder gekoppelde omleidingen tot herverbinding.
- **Gebruik van alleen collectie-instellingen terwijl GPO iets anders afdwingt:** GPO-instellingen hebben voorrang op de instellingen in Server Manager. Als schijven ondanks uitschakelen in de collectie toch zichtbaar blijven, controleer dan conflicterende GPO's met `gpresult /h`.
- **Alleen klembord blokkeren maar schijfomleiding open laten:** Gebruikers kunnen dan nog steeds bestanden overzetten via `\\tsclient\C`. Combineer klembord- en schijfbeperkingen altijd in hetzelfde beveiligingsprofiel.
- **Vergeten van RD Gateway Resource Authorization Policies (RD RAP):** Voor externe gebruikers kun je apparaatomleiding ook extra op de RD Gateway (in de CAP onder *Device Redirection*) afdwingen, zodat interne gebruikers meer mogen dan externe gebruikers.

## Controle achteraf

Controleer op een RD Session Host of de GPO correct is toegepast en of de registerwaarden op `1` staan.

```powershell safe
Invoke-Command -ComputerName "SRV-RDSH01.contoso.local" -ScriptBlock {
    Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" `
        -Name fDisableClip, fDisableCdm, fDisablePNPRedir, fDisableCcm -ErrorAction SilentlyContinue
}
```

Meld je daarna met een testaccount aan via `mstsc.exe` (met lokale schijven en klembord aangevinkt in de client) en controleer dat `\\tsclient` niet bereikbaar is en dat kopieren en plakken tussen client en RDS-sessie wordt geblokkeerd.
---
id: wsrv-rds-fair-share-cpu-netwerk
title: RDS Dynamic Fair Share Scheduling (DFSS) voor CPU, schijf en netwerk controleren
category: windows-server
subcategory: Remote Desktop Services
description: Controleer en beheer Dynamic Fair Share Scheduling (DFSS) op RD Session Hosts om CPU-, schijf- en netwerkresources eerlijk over gebruikers te verdelen.
kind: reference
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, Performance]
tags: [rds, dfss, fair share, cpu, disk, netwerk, session host, performance, noisy neighbor, powershell]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-rds-sessies-beheren, wsrv-rds-broker-farm-load-balancing, windows-server-rds-session-host-gebruikerslimieten-timeouts, wsrv-rds-fslogix-cloud-cache-vhd-compaction]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een RD Session Host delen tientallen gebruikers tegelijk dezelfde fysieke of virtuele CPU-cores, schijf-I/O en netwerkbandbreedte. Zonder regulering kan een enkele gebruiker met een zware Excel-macro, video-encode of grote bestandsoverdracht de hele server vertragen (het zogenoemde *noisy neighbor*-effect).

Windows Server activeert op RD Session Hosts standaard **Dynamic Fair Share Scheduling (DFSS)** voor drie resourcecategorieen: CPU, schijf-I/O en netwerk. DFSS grijpt alleen in wanneer er daadwerkelijk schaarste ontstaat; bij lage belasting mag een enkele gebruiker dus gewoon de volledige capaciteit benutten.

| Fair Share-onderdeel | WMI-eigenschap (`Win32_TerminalServiceSetting`) | Registerpad en waarde | Standaard op RDSH |
| --- | --- | --- | --- |
| CPU Fair Share | `EnableDFSS` | `HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Quota System\EnableCpuQuota` | `1` (Ingeschakeld) |
| Disk Fair Share | `EnableDiskFSS` | `HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\Disk\EnableFairShare` | `1` (Ingeschakeld) |
| Network Fair Share | `EnableNetworkFSS` | `HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\NetFS\EnableFairShare` | `1` (Ingeschakeld) |

## Stappenplan

Controleer eerst op alle RD Session Hosts de huidige status van CPU, Disk en Network Fair Share via WMI/CIM en het register.

```powershell safe
$hosts = @("SRV-RDSH01.contoso.local", "SRV-RDSH02.contoso.local")

Invoke-Command -ComputerName $hosts -ScriptBlock {
    $ts = Get-CimInstance -Namespace "root\cimv2\TerminalServices" -ClassName Win32_TerminalServiceSetting
    [PSCustomObject]@{
        Server           = $env:COMPUTERNAME
        EnableDFSS       = $ts.EnableDFSS
        EnableDiskFSS    = $ts.EnableDiskFSS
        EnableNetworkFSS = $ts.EnableNetworkFSS
    }
} | Format-Table -AutoSize
```

Controleer indien gewenst ook direct de onderliggende registerwaarden op een lokale RD Session Host om zeker te weten dat geen oud hardening-script DFSS heeft uitgeschakeld.

```powershell safe
$paden = @(
    @{ Naam = "CPU"; Pad = "HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Quota System"; Waarde = "EnableCpuQuota" },
    @{ Naam = "Disk"; Pad = "HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\Disk"; Waarde = "EnableFairShare" },
    @{ Naam = "Netwerk"; Pad = "HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\NetFS"; Waarde = "EnableFairShare" }
)

foreach ($item in $paden) {
    $val = (Get-ItemProperty -Path $item.Pad -Name $item.Waarde -ErrorAction SilentlyContinue).($item.Waarde)
    [PSCustomObject]@{ Onderdeel = $item.Naam; RegisterWaarde = $val }
}
```

Als een van de onderdelen per ongeluk op `0` staat en je DFSS weer wilt inschakelen, pas je de instelling aan via `Set-ItemProperty` (of via Group Policy onder *Remote Desktop Session Host > Session Time Limits / Fair Share*) en herstart je de Session Host tijdens een onderhoudsvenster.

```powershell change admin
# Schakel CPU, Disk en Network Fair Share weer in (vereist herstart)
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Quota System" -Name "EnableCpuQuota" -Value 1 -Type DWord
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\Disk" -Name "EnableFairShare" -Value 1 -Type DWord
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\TSFairShare\NetFS" -Name "EnableFairShare" -Value 1 -Type DWord
```

## Voorbeeld

Onderstaande uitvoer laat de controle van DFSS zien op twee RD Session Hosts in een productiecollectie, gevolgd door een korte prestatiemeting van CPU en actieve sessies.

```text output
PS C:\> Invoke-Command -ComputerName SRV-RDSH01, SRV-RDSH02 -ScriptBlock {
    $ts = Get-CimInstance -Namespace "root\cimv2\TerminalServices" -ClassName Win32_TerminalServiceSetting
    [PSCustomObject]@{ Server=$env:COMPUTERNAME; EnableDFSS=$ts.EnableDFSS; EnableDiskFSS=$ts.EnableDiskFSS; EnableNetworkFSS=$ts.EnableNetworkFSS }
} | Format-Table -AutoSize

Server     EnableDFSS EnableDiskFSS EnableNetworkFSS
------     ---------- ------------- ----------------
SRV-RDSH01          1             1                1
SRV-RDSH02          1             1                1
```

## Veelvoorkomende fouten

- **DFSS uitschakelen zonder grondige reden:** Sommige oude handleidingen raden aan `EnableCpuQuota` uit te schakelen bij CPU-klachten, maar op multi-user servers verergert dat juist het *noisy neighbor*-probleem. Schakel CPU Fair Share alleen uit op single-user VDI-machines of in specifieke benchmarktests.
- **Vergeten te herstarten na wijziging:** Wijzigingen in `EnableCpuQuota` en de `TSFairShare`-registersleutels worden pas volledig actief na een herstart van de RD Session Host.
- **Verwachten dat DFSS geheugen (RAM) beperkt:** DFSS reguleert CPU, schijf-I/O en netwerk, maar geen geheugenverbruik. Een gebruiker met tientallen browser-tabbladen kan nog steeds het RAM uitputten; gebruik hiervoor browserbeleid of extra RAM-capaciteit.
- **Verkeerde diagnose bij hypervisor-overcommit:** Als de onderliggende Hyper-V- of VMware-host overbelast is (`CPU Ready` hoog), kan DFSS binnen de gast-VM de vertraging niet verhelpen.

## Controle achteraf

Meet tijdens piekbelasting de verhouding tussen actieve sessies, totale CPU-belasting en processorwachtrij om te beoordelen of extra capaciteit of load balancing nodig is.

```powershell safe
Get-Counter -Counter @(
    "\Processor(_Total)\% Processor Time",
    "\System\Processor Queue Length",
    "\Terminal Services\Active Sessions"
) -SampleInterval 2 -MaxSamples 3
```

Controleer dat de `Processor Queue Length` structureel niet langdurig boven het dubbele aantal vCPU's uitkomt en dat alle drie de DFSS-waarden op `1` staan.
---
id: wsrv-rds-fslogix-cloud-cache-vhd-compaction
title: FSLogix profielcontainers optimaliseren: VHDX-compactie, uitsluitingen en foutanalyse
category: windows-server
subcategory: Remote Desktop Services
description: Optimaliseer FSLogix-profielcontainers op RD Session Hosts met automatische VHDX-compactie, redirections.xml en loganalyse.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Remote Desktop Services, FSLogix, Storage]
tags: [fslogix, vhdx, compactie, cloud cache, redirections.xml, profielcontainer, rds, vdi, troubleshooting, powershell]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-rds-upd-fslogix-profielcontainers, wsrv-rds-fair-share-cpu-netwerk, wsrv-rds-event-logs-aanmeldproblemen, wsrv-rds-shortpath-avd-hybride-vergelijk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

FSLogix-profielcontainers slaan het volledige gebruikersprofiel op in een dynamisch groeiend `.vhdx`-bestand op een netwerkshare (`VHDLocations`) of via Cloud Cache (`CCDLocations`). Zonder actief onderhoud blijven deze VHDX-bestanden groeien, ook wanneer gebruikers tijdelijke bestanden, Teams-cache of browsercache verwijderen. Dat leidt tot onnodig opslagverbruik en tragere aan- en afmeldtijden.

Door **automatische VHDX-compactie** bij afmelden in te schakelen, tijdelijke mappen uit te sluiten via `redirections.xml` en FSLogix-logboeken gericht te controleren, houd je profielcontainers compact en voorkom je dat gebruikers met een tijdelijk profiel worden aangemeld.

| FSLogix-instelling (`HKLM:\SOFTWARE\FSLogix\Profiles`) | Aanbevolen waarde | Doel |
| --- | --- | --- |
| `VHDCompactDisk` | `1` (DWORD) | Voert bij afmelden automatisch VHDX-compactie uit |
| `VolumeType` | `VHDX` (String) | Gebruikt het moderne, robuustere VHDX-formaat |
| `RedirXMLSourceFolder` | `\\SRV-FS01\FSLogixConfig$` | Centrale locatie voor `redirections.xml` |
| `CleanupInvalidSessions` | `1` (DWORD) | Ruimt achtergebleven profielvergrendelingen op |
| `CCDLocations` | `type=smb,connectionString=...` | Cloud Cache voor replicatie over meerdere shares (optioneel) |

## Stappenplan

Controleer eerst de huidige FSLogix-configuratie en eventuele actieve uitsluitingen op een RD Session Host.

```powershell safe
# Huidige FSLogix Profile-instellingen uitlezen
Get-ItemProperty -Path "HKLM:\SOFTWARE\FSLogix\Profiles" |
    Select-Object Enabled, VolumeType, VHDLocations, CCDLocations, VHDCompactDisk, RedirXMLSourceFolder, SizeInMBs

# Actieve omleidingen uit redirections.xml controleren met de FSLogix CLI
& "C:\Program Files\FSLogix\Apps\frx.exe" list-redirects
```

Schakel automatische VHDX-compactie en opruiming van ongeldige sessies in (bij voorkeur via GPO voor alle Session Hosts, of direct via PowerShell tijdens een test).

```powershell change admin
$fslogixPad = "HKLM:\SOFTWARE\FSLogix\Profiles"

Set-ItemProperty -Path $fslogixPad -Name "VHDCompactDisk" -Value 1 -Type DWord
Set-ItemProperty -Path $fslogixPad -Name "CleanupInvalidSessions" -Value 1 -Type DWord
Set-ItemProperty -Path $fslogixPad -Name "RedirXMLSourceFolder" -Value "\\SRV-FS01.contoso.local\FSLogixConfig$" -Type String
```

Voor bestaande, sterk gegroeide VHDX-bestanden die momenteel **niet** zijn gekoppeld (gebruiker is afgemeld), kun je eenmalig offline compactie uitvoeren vanaf een beheerserver met de Hyper-V PowerShell-module.

```powershell change admin
# Offline VHDX-compactie van losgekoppelde profielcontainers groter dan 5 GB
$share = "\\SRV-FS01.contoso.local\FSLogixProfiles"
Get-ChildItem -Path $share -Filter "*.vhdx" -Recurse |
    Where-Object { $_.Length -gt 5GB } |
    ForEach-Object {
        try {
            Optimize-VHD -Path $_.FullName -Mode Full -ErrorAction Stop
            Write-Output "Gecomprimeerd: $($_.Name)"
        } catch {
            Write-Warning "Overgeslagen (mogelijk in gebruik): $($_.Name) - $($_.Exception.Message)"
        }
    }
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van FSLogix-foutmeldingen en compactieresultaten uit het operationele Event Log op `SRV-RDSH01.contoso.local`.

```text output
PS C:\> Get-WinEvent -LogName "Microsoft-FSLogix-Apps/Operational" -MaxEvents 4 | Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-List

TimeCreated      : 9-12-2026 16:42:18
Id               : 25
LevelDisplayName : Information
Message          : Profile loaded for user j.devries (SID: S-1-5-21-1048291044-391028471-882910442-1124).

TimeCreated      : 9-12-2026 16:41:02
Id               : 26
LevelDisplayName : Information
Message          : Profile unloaded and VHDX compacted for user m.bakker. Reclaimed: 1420 MB.
```

## Veelvoorkomende fouten

- **Zowel `VHDLocations` als `CCDLocations` tegelijk instellen:** Wanneer beide sleutels gevuld zijn, krijgt Cloud Cache voorrang of ontstaat onvoorspelbaar gedrag. Gebruik ofwel `VHDLocations` (direct SMB) ofwel `CCDLocations` (Cloud Cache), nooit beide tegelijk.
- **Te agressieve uitsluitingen in `redirections.xml`:** Het uitsluiten van kernmappen zoals `AppData\Local\Microsoft\Credentials` breekt SSO en Microsoft 365-aanmeldingen. Sluit alleen aantoonbaar grote cachemappen uit (zoals browsercache of tijdelijke logmappen).
- **Antivirus scant de VHDX-bestanden tijdens aanmelding:** Zonder AV-uitsluitingen op `.vhd`, `.vhdx`, `.lock` en het FSLogix-proces ontstaan vertragingen en `STATUS_SHARING_VIOLATION`-fouten (lock-problemen).
- **Onvoldoende lokale schijfruimte bij Cloud Cache:** Cloud Cache houdt een lokale kopie bij in `C:\ProgramData\FSLogix\Cache`. Als de C-schijf van de Session Host volloopt, kunnen nieuwe gebruikers niet meer aanmelden.

## Controle achteraf

Controleer de FSLogix-logbestanden en het Event Log op waarschuwingen of fouten bij het aankoppelen en comprimeren van profielen.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName   = "Microsoft-FSLogix-Apps/Operational"
    Level     = 2, 3
    StartTime = (Get-Date).AddHours(-24)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, LevelDisplayName, Message -First 10

Get-ChildItem -Path "C:\ProgramData\FSLogix\Logs\Profile" | Sort-Object LastWriteTime -Descending | Select-Object -First 3 Name, LastWriteTime
```

Controleer dat er geen herhalende fouten (zoals *Unable to attach VHD* of *Access Denied*) in het Event Log voorkomen en dat de nieuwste profiellogbestanden melding maken van een geslaagde `VHDCompactDisk`-uitvoering.
---
id: wsrv-rds-broker-farm-load-balancing
title: RDS Session Host load balancing en relatieve servergewichten afstemmen
category: windows-server
subcategory: Remote Desktop Services
description: Stem de sessieverdeling over RD Session Hosts af met relatieve gewichten, sessielimieten en drain mode via PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services]
tags: [rds, load balancing, session host, drain mode, server weight, connection broker, collectie, powershell, capaciteit]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-rds-sessies-beheren, wsrv-rds-ha-connection-broker-sql, wsrv-rds-fair-share-cpu-netwerk, windows-server-remoteapp-sessiehost-collectie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een RDS-sessiecollectie uit meerdere RD Session Hosts bestaat, bepaalt de RD Connection Broker op welke server een nieuwe gebruikerssessie terechtkomt. Standaard krijgt elke server een relatief gewicht (`Relative Weight`) van `100`, waardoor nieuwe sessies gelijkmatig worden verdeeld.

In de praktijk verschillen Session Hosts soms in hardwarecapaciteit (bijvoorbeeld een nieuwere host met meer CPU en RAM) of wil je een server rustig leeg laten lopen voor onderhoud (**Drain Mode**). Door het huidige sessieaantal, de relatieve gewichten en de verbindingsstatus (`NewConnectionAllowed`) gericht te beheren, voorkom je overbelasting op individuele servers en voer je onderhoud uit zonder gebruikers ruw af te sluiten.

| Instelling | Locatie | Effect op sessieverdeling |
| --- | --- | --- |
| `Relative Weight` (1 - 10000) | Server Manager (Collection > Load Balancing) | Server met gewicht 200 krijgt tweemaal zoveel nieuwe sessies als gewicht 100 |
| `Session Limit` | Server Manager (Collection > Load Balancing) | Harde bovengrens voor maximaal aantal sessies per Session Host |
| `NewConnectionAllowed = No` | PowerShell `Set-RDSessionHost` (Drain Mode) | Geen nieuwe sessies; bestaande verbroken sessies mogen nog wel herverbinden |
| `Active / Disconnected`-telling | PowerShell `Get-RDUserSession` | Geeft actueel inzicht in werkelijke belasting per host |

## Stappenplan

Controleer eerst de huidige load balancing-instellingen, de drain-status per Session Host en het actuele aantal sessies per server.

```powershell safe
Import-Module RemoteDesktop

$broker = "SRV-RDCB01.contoso.local"
$collectie = "Kantoor-Desktops"

# Load balancing-configuratie van de collectie tonen
Get-RDSessionCollectionConfiguration -CollectionName $collectie -LoadBalancing -ConnectionBroker $broker

# Drain-status van elke Session Host opvragen
Get-RDSessionHost -CollectionName $collectie -ConnectionBroker $broker

# Aantal actieve en verbroken sessies per Session Host tellen
Get-RDUserSession -CollectionName $collectie -ConnectionBroker $broker |
    Group-Object -Property HostServer |
    Select-Object @{Name="SessionHost";Expression={$_.Name}}, Count |
    Sort-Object Count -Descending
```

Wil je `SRV-RDSH01.contoso.local` voorbereiden op Windows Updates of onderhoud, schakel dan **Drain Mode** in door nieuwe verbindingen te weigeren. Bestaande gebruikers merken niets en kunnen hun werk afronden.

```powershell change admin
Import-Module RemoteDesktop

# Drain mode inschakelen (geen nieuwe sessies toestaan)
Set-RDSessionHost -SessionHost "SRV-RDSH01.contoso.local" `
    -NewConnectionAllowed No `
    -ConnectionBroker "SRV-RDCB01.contoso.local"
```

Pas voor ongelijke hardware het relatieve gewicht en de sessielimiet aan in **Server Manager > Remote Desktop Services > Collections > Kantoor-Desktops > Tasks > Edit Properties > Load Balancing** (bijvoorbeeld `200` voor een zwaardere host en `100` voor een lichtere host). Schakel na onderhoud Drain Mode weer uit zodat de host opnieuw sessies aanneemt.

```powershell change admin
# Host na onderhoud weer opnemen in de load balancing
Set-RDSessionHost -SessionHost "SRV-RDSH01.contoso.local" `
    -NewConnectionAllowed Yes `
    -ConnectionBroker "SRV-RDCB01.contoso.local"
```

## Voorbeeld

Onderstaande uitvoer toont het overzicht van Session Hosts en hun sessieverdeling tijdens het leegdraaien van `SRV-RDSH01.contoso.local`.

```text output
PS C:\> Get-RDSessionHost -CollectionName "Kantoor-Desktops" -ConnectionBroker "SRV-RDCB01.contoso.local"

CollectionName   SessionHost              NewConnectionAllowed
--------------   -----------              --------------------
Kantoor-Desktops SRV-RDSH01.contoso.local No
Kantoor-Desktops SRV-RDSH02.contoso.local Yes
Kantoor-Desktops SRV-RDSH03.contoso.local Yes

PS C:\> Get-RDUserSession -CollectionName "Kantoor-Desktops" -ConnectionBroker "SRV-RDCB01.contoso.local" | Group-Object HostServer | Select-Object Name, Count

Name                     Count
----                     -----
SRV-RDSH02.contoso.local    28
SRV-RDSH03.contoso.local    27
SRV-RDSH01.contoso.local     4
```

## Veelvoorkomende fouten

- **Gebruikers blijven toch op een host in Drain Mode terechtkomen:** Dat is normaal gedrag voor *verbroken* (disconnected) sessies. De Connection Broker stuurt gebruikers altijd terug naar hun bestaande sessie om dataverlies te voorkomen. Wacht tot die sessies zijn afgemeld of stel redelijke idle/disconnected timeouts in.
- **Vergeten Drain Mode terug te zetten na patchen:** Na een herstart blijft `NewConnectionAllowed` op `No` staan in de brokerdatabase. Controleer na elk onderhoudsvenster altijd `Get-RDSessionHost`.
- **Alleen op sessieaantal vertrouwen zonder CPU/RAM te meten:** De RD Connection Broker verdeelt op basis van sessieaantal en relatief gewicht, niet op realtime CPU- of geheugenverbruik. Combineer gewichten dus met monitoring op CPU en RAM.
- **Direct verbinden op hostnaam omzeilt de Connection Broker:** Als gebruikers via een oud `.rdp`-bestand rechtstreeks verbinden met `SRV-RDSH01` in plaats van via RD Web Access of een broker-`.rdp`-bestand met `loadbalanceinfo`, werkt load balancing niet.

## Controle achteraf

Verifieer na onderhoud of herverdeling dat alle beoogde Session Hosts op `NewConnectionAllowed : Yes` staan en dat nieuwe sessies netjes over de farm worden verdeeld.

```powershell safe
Get-RDSessionHost -CollectionName "Kantoor-Desktops" -ConnectionBroker "SRV-RDCB01.contoso.local" |
    Select-Object SessionHost, NewConnectionAllowed

Get-RDSessionCollectionConfiguration -CollectionName "Kantoor-Desktops" -LoadBalancing -ConnectionBroker "SRV-RDCB01.contoso.local"
```

Controleer in de uitvoer dat alle actieve servers `Yes` tonen en dat de relatieve gewichten en sessielimieten aansluiten op de beschikbare servercapaciteit.
---
id: wsrv-rds-udp-transport-troubleshooting
title: RDS over UDP (poort 3391) naast TCP 3389 configureren en verbindingsproblemen oplossen
category: windows-server
subcategory: Remote Desktop Services
description: Configureer RDP over UDP op RD Gateway (poort 3391) en RD Session Hosts (poort 3389) en los haperende of vastlopende UDP-sessies op.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Remote Desktop Services, Netwerken, Firewall]
tags: [rds, udp, tcp, 3391, 3389, rd gateway, rdp, troubleshooting, firewall, netwerk]
wp: [P2-K1-W2, P2-K2-W1]
related: [windows-server-rd-gateway-concept-inrichten, wsrv-rds-event-logs-aanmeldproblemen, wsrv-rds-shortpath-avd-hybride-vergelijk, wsrv-rds-rd-web-access-certificaten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne versies van het Remote Desktop Protocol (RDP 8.0 en nieuwer) gebruiken standaard zowel TCP als UDP. TCP verzorgt de betrouwbare basisverbinding en authenticatie, terwijl UDP (met DTLS-versleuteling) de grafische weergave, audio en invoer met aanzienlijk lagere latentie transporteert. Zeker bij thuiswerkers of WAN-verbindingen met lichte packet loss maakt UDP het verschil tussen een vloeiende en een schokkerige sessie.

Tegelijkertijd veroorzaakt een half-geconfigureerde firewall, strenge NAT-router of een VPN-tunnel met lage MTU soms dat RDP-sessies na enkele seconden bevriezen wanneer de client probeert om te schakelen naar UDP. Door de poorten, RD Gateway-instellingen en client-/serverbeleid gericht te controleren, los je deze haperingen structureel op.

| Verbindingspad | TCP-poort | UDP-poort | Component |
| --- | --- | --- | --- |
| Extern naar RD Gateway | TCP 443 (HTTPS) | UDP 3391 (DTLS) | `SRV-RDGW01` + externe firewall |
| RD Gateway / Intern naar RD Session Host | TCP 3389 | UDP 3389 | `SRV-RDSH01` + interne firewall |
| Serverbeleid `SelectTransport` | `0` = Beide, `1` = Alleen TCP, `2` = Beide proberen | N.v.t. | `HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services` |
| Clientbeleid `fClientDisableUDP` | `0` = UDP aan, `1` = Alleen TCP | N.v.t. | `HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services\Client` |

## Stappenplan

Controleer eerst op de RD Session Host en de RD Gateway of de benodigde TCP- en UDP-eindpunten luisteren en of de Windows Firewall-regels actief zijn.

```powershell safe
# Op de RD Session Host: controleer TCP en UDP poort 3389
Get-NetTCPConnection -LocalPort 3389 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, State
Get-NetUDPEndpoint -LocalPort 3389 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort

# Controleer de Windows Firewall-regels voor Remote Desktop
Get-NetFirewallRule -DisplayGroup "Remote Desktop" | Select-Object Name, DisplayName, Enabled, Direction, Action
```

Controleer daarna op de RD Gateway-server of UDP-transport op poort 3391 is ingeschakeld via de `RemoteDesktopServices`-provider.

```powershell safe
Import-Module RemoteDesktopServices
Get-Item -Path "RDS:\GatewayServer\TransportSettings\UDP\Enabled"
Get-Item -Path "RDS:\GatewayServer\TransportSettings\UDP\Port"
Get-NetUDPEndpoint -LocalPort 3391 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort
```

Als UDP op de RD Gateway nog uitstaat maar je externe firewall poort UDP 3391 toestaat, schakel je UDP als volgt in en herstart je de Gateway-service.

```powershell change admin
Import-Module RemoteDesktopServices
Set-Item -Path "RDS:\GatewayServer\TransportSettings\UDP\Enabled" -Value 1
Set-Item -Path "RDS:\GatewayServer\TransportSettings\UDP\Port" -Value 3391
Restart-Service -Name TSGateway -Force
```

Bevriezen sessies bij specifieke VPN- of thuiswerkplekken door packetfragmentatie op UDP, test dan eerst of het uitschakelen van UDP op de **client** het probleem wegneemt (als diagnosemiddel, niet direct op alle servers).

```powershell change admin
# Alleen op een testclient om UDP-problemen te isoleren (1 = UDP uit, 0 = UDP aan)
$clientPad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services\Client"
if (-not (Test-Path $clientPad)) { New-Item -Path $clientPad -Force | Out-Null }
Set-ItemProperty -Path $clientPad -Name "fClientDisableUDP" -Value 1 -Type DWord
```

## Voorbeeld

Onderstaande uitvoer op `SRV-RDGW01.contoso.local` laat zien dat UDP-transport op poort 3391 actief is en dat het UDP-eindpunt luistert.

```text output
PS C:\> Get-Item -Path "RDS:\GatewayServer\TransportSettings\UDP\Enabled", "RDS:\GatewayServer\TransportSettings\UDP\Port" | Select-Object Name, CurrentValue

Name    CurrentValue
----    ------------
Enabled 1
Port    3391

PS C:\> Get-NetUDPEndpoint -LocalPort 3391 | Select-Object LocalAddress, LocalPort, OwningProcess

LocalAddress LocalPort OwningProcess
------------ --------- -------------
0.0.0.0           3391          2148
::                3391          2148
```

## Veelvoorkomende fouten

- **Externe firewall laat alleen TCP 443 door, maar niet UDP 3391:** De RD Gateway meldt aan de client dat UDP beschikbaar is, waarna de client over UDP probeert te verbinden en korte tijd haperingen ervaart voordat fallback naar TCP plaatsvindt. Open UDP 3391 of schakel UDP op de RD Gateway uit.
- **MTU-fragmentatie over VPN-tunnels:** UDP-pakketten met DTLS-overhead raken soms gefragmenteerd binnen IPsec/SSL-VPN's, waardoor het beeld na 10 tot 30 seconden vastloopt. Verlaag de VPN-MTU of sluit RDP-verkeer uit van de VPN (split tunneling via RD Gateway).
- **Reverse proxy of load balancer ondersteunt geen UDP 3391:** Veel HTTP/HTTPS-load balancers sturen alleen TCP 443 door. Zorg bij een load balancer voor een aparte UDP 3391-virtuele service met sessie-persistentie (source IP).
- **Vergeten van UDP 3389 op de interne firewall:** Ook intern tussen client en RD Session Host moet UDP 3389 openstaan; alleen TCP 3389 openen dwingt elke sessie terug naar langzamer TCP-transport.

## Controle achteraf

Controleer tijdens een actieve RDP-sessie het verbindingsicoon in de bovenste verbindingsbalk van `mstsc.exe` (klik op het signaalicoon om te zien of **UDP is enabled** wordt weergegeven) en controleer op de server of UDP-eindpunten actief zijn.

```powershell safe
Get-NetUDPEndpoint -LocalPort 3389, 3391 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" -Name SelectTransport -ErrorAction SilentlyContinue
```

Controleer in de uitvoer dat de verwachte UDP-poorten luisteren en dat `mstsc.exe` zonder bevriezingen of terugvalmeldingen een stabiele verbinding toont.
---
id: wsrv-rds-shortpath-avd-hybride-vergelijk
title: On-premises RDS versus Azure Virtual Desktop (AVD): architectuur en migratiepad
category: windows-server
subcategory: Remote Desktop Services
description: Vergelijk de architectuur van on-premises RDS met Azure Virtual Desktop (AVD) en inventariseer een bestaande RDS-farm voor migratie.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, Azure Virtual Desktop, Cloud]
tags: [rds, avd, azure virtual desktop, rdp shortpath, migratie, architectuur, hybride, vdi, fslogix, cloud]
wp: [B1-K2-W1, P2-K1-W1]
related: [rds-rollen-licenties-concept, windows-server-rds-upd-fslogix-profielcontainers, wsrv-rds-fslogix-cloud-cache-vhd-compaction, wsrv-rds-udp-transport-troubleshooting]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties met een bestaande on-premises Remote Desktop Services-omgeving (RDS) staan vaak voor de vraag of zij bij een hardwarevervanging moeten upgraden naar Windows Server 2025 RDS of moeten overstappen naar **Azure Virtual Desktop (AVD)**. Beide platformen bieden gepubliceerde bureaubladen en RemoteApps, maar verschillen fundamenteel in infrastructuurbeheer, beveiligingsmodel en netwerkarchitectuur.

Bij on-premises RDS beheer, patch en beveilig je zelf de volledige infrastructuurlaag (RD Connection Broker, RD Web Access, RD Gateway, RD Licensing en SQL HA). Bij AVD neemt Microsoft deze *control plane* volledig over als PaaS-dienst en maken Session Hosts alleen **uitgaande** verbindingen (Reverse Connect), zodat je geen inkomende poorten (zoals 443 of 3389) meer op internet hoeft open te zetten. Met **RDP Shortpath** bouwt AVD bovendien directe UDP-verbindingen op (via STUN/TURN of beheerde netwerken) voor lage latentie.

| Onderdeel | On-premises RDS (Windows Server) | Azure Virtual Desktop (AVD) |
| --- | --- | --- |
| Infrastructuurrollen (Broker/Web/GW) | Zelf hosten, patchen en HA inrichten | Volledig beheerd door Microsoft (PaaS) |
| Besturingssysteem Session Hosts | Windows Server 2022 / 2025 | Windows 11 Enterprise Multi-session of Windows Server |
| Inkomende firewallpoorten | TCP 443 + UDP 3391 (RD Gateway) | Geen inkomende poorten nodig (Reverse Connect) |
| Netwerkoptimalisatie | RDP over UDP 3389 / 3391 | RDP Shortpath (UDP direct, STUN/TURN of ExpressRoute/VPN) |
| Profielbeheer | FSLogix op lokale SMB-share / SOFS | FSLogix op Azure Files of Azure NetApp Files |
| Licentiemodel | Windows Server + RDS CAL's (Per User/Device) | Microsoft 365 E3/E5 / Business Premium (of RDS CAL voor Server OS) |

## Stappenplan

Voordat je een migratiepad naar AVD of een hybride fase ontwerpt, breng je de huidige on-premises RDS-omgeving volledig in kaart met een read-only inventarisatie vanaf de RD Connection Broker.

```powershell safe
Import-Module RemoteDesktop

$broker = "SRV-RDCB01.contoso.local"

# 1. Alle RDS-servers en rollen inventariseren
Get-RDServer -ConnectionBroker $broker | Format-Table Server, Roles -AutoSize

# 2. Sessiecollecties en aantallen gebruikerssessies ophalen
Get-RDSessionCollection -ConnectionBroker $broker | Select-Object CollectionName, Size, ResourceType

# 3. Gepubliceerde RemoteApps exporteren voor AVD Application Groups
Get-RDRemoteApp -ConnectionBroker $broker |
    Select-Object CollectionName, DisplayName, Alias, FilePath |
    Export-Csv -Path "C:\Reports\RDS-RemoteApps-Inventaris.csv" -NoTypeInformation -Encoding UTF8
```

Test daarna vanaf een representatief netwerksegment of de vereiste uitgaande HTTPS-eindpunten voor de AVD-control plane bereikbaar zijn.

```powershell safe
$avdEndpoints = @(
    "rdweb.wvd.microsoft.com",
    "rdbroker.wvd.microsoft.com",
    "rdgateway.wvd.microsoft.com"
)

foreach ($endpoint in $avdEndpoints) {
    Test-NetConnection -ComputerName $endpoint -Port 443 |
        Select-Object ComputerName, RemoteAddress, TcpTestSucceeded
}
```

Gebruik deze gegevens om het gefaseerde migratiepad op te stellen:
1. **Standaardiseer profielen:** Migreer eerst eventuele User Profile Disks (UPD) naar FSLogix-profielcontainers, omdat FSLogix op zowel on-premises RDS als AVD draait.
2. **Hybride identiteit:** Richt Microsoft Entra Connect in (indien nog niet aanwezig) en test Conditional Access met MFA.
3. **Pilot Host Pool:** Zet een kleine AVD Host Pool op met Windows 11 Multi-session en test netwerklatentie naar on-premises databases via VPN of ExpressRoute.
4. **Gefaseerde overgang:** Verplaats gebruikers per afdeling van on-premises RDS-collecties naar AVD Application Groups.

## Voorbeeld

Onderstaande uitvoer toont een beknopte inventarisatie van een on-premises RDS-omgeving en de bereikbaarheidstest richting de AVD-eindpunten vanaf `SRV-RDCB01.contoso.local`.

```text output
PS C:\> Get-RDSessionCollection -ConnectionBroker "SRV-RDCB01.contoso.local" | Format-Table CollectionName, Size, ResourceType -AutoSize

CollectionName   Size ResourceType
--------------   ---- ------------
Kantoor-Desktops    3 Remote Desktop
Financien-Apps      2 RemoteApp Programs

PS C:\> Test-NetConnection -ComputerName "rdweb.wvd.microsoft.com" -Port 443 | Select-Object ComputerName, TcpTestSucceeded

ComputerName            TcpTestSucceeded
------------            ----------------
rdweb.wvd.microsoft.com             True
```

## Veelvoorkomende fouten

- **Databaselatentie onderschatten bij hybride migratie:** Als een legacy ERP-applicatie op een AVD Session Host in Azure staat maar de SQL-database nog on-premises draait, kunnen chattige applicaties traag worden. Test applicaties altijd realistisch in een pilot of verplaats de backend mee.
- **FSLogix-profielen niet voorbereiden:** Direct overstappen van lokale profielen of UPD naar AVD zonder proefmigratie leidt tot verlies van gebruikersinstellingen. Stap eerst over op FSLogix.
- **Kosten van altijd-aan VM's vergeten:** In tegenstelling tot on-premises hardware betaal je in Azure per draaiuur. Zonder AVD Scaling Plans (autoscale buiten kantoortijden) vallen de maandkosten onnodig hoog uit.
- **RDP Shortpath blokkeren op bedrijfsfirewalls:** Als uitgaand UDP (STUN op poort 3478) wordt geblokkeerd door een proxy of firewall, valt AVD terug op TCP via de AVD Gateway met hogere latentie tot gevolg.

## Controle achteraf

Verifieer dat de inventarisatiebestanden compleet zijn en dat alle RDS-collecties en gepubliceerde applicaties zijn meegenomen in het migratieoverzicht.

```powershell safe
Import-Csv -Path "C:\Reports\RDS-RemoteApps-Inventaris.csv" | Format-Table CollectionName, DisplayName, FilePath -AutoSize
```

Controleer met applicatie-eigenaren of alle vermelde applicaties compatibel zijn met Windows 11 Enterprise Multi-session en welke netwerkverbindingen (VPN/ExpressRoute) vereist zijn.
---
id: wsrv-rds-event-logs-aanmeldproblemen
title: RDS-aanmeld- en verbrekingsproblemen onderzoeken via TerminalServices Event Logs
category: windows-server
subcategory: Remote Desktop Services
description: Onderzoek mislukte RDS-aanmeldingen, plotselinge verbrekingen en tijdelijke profielen gericht via de TerminalServices Event Logs.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Remote Desktop Services, Event Logs]
tags: [rds, troubleshooting, event logs, terminalservices, event id, aanmeldproblemen, disconnect, powershell, get-winevent]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-rds-sessies-beheren, wsrv-rds-licensing-per-user-per-device, wsrv-rds-fslogix-cloud-cache-vhd-compaction, wsrv-rds-udp-transport-troubleshooting]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker meldt dat een RDS-sessie niet opstart, direct wordt verbroken of met een leeg bureaublad opent, geeft de clientmelding (`mstsc.exe`) vaak weinig detail. Windows Server registreert echter elke stap van de sessielevenscyclus — van netwerkauthenticatie tot profiellading en verbrekingsreden — in specifieke **TerminalServices Event Logs**.

Door deze logboeken met `Get-WinEvent` op de juiste serverrol (RD Gateway, RD Connection Broker of RD Session Host) te filteren op tijdstip, gebruikersnaam en Event ID, achterhaal je binnen enkele minuten of de oorzaak zit in authenticatie, licenties, netwerkverbreking of het gebruikersprofiel.

| Event Log | Belangrijke Event ID's | Betekenis |
| --- | --- | --- |
| `TerminalServices-RemoteConnectionManager/Operational` | `1149` | Geslaagde netwerkauthenticatie (bevat bron-IP en gebruikersnaam) |
| `TerminalServices-LocalSessionManager/Operational` | `21`, `22`, `23`, `24`, `25`, `39`, `40` | Aanmelden (21), shell gestart (22), afmelden (23), verbroken (24), herverbonden (25), reden van disconnect (39/40) |
| `TerminalServices-SessionBroker-Client/Operational` | `1296`, `1306` | Session Host mist verbinding met Broker (1296) of verbindingsfout |
| `TerminalServices-Gateway/Operational` | `200`, `302`, `303` | RD Gateway CAP/RAP-autorisatie geslaagd of geweigerd |
| `Microsoft-Windows-User Profile Service/Operational` | `1500`, `1511`, `1515` | Kan gebruikersprofiel niet laden; tijdelijk profiel gestart |

## Stappenplan

Controleer eerst de meest recente aanmeld- en verbrekingsgebeurtenissen op de RD Session Host waarop de gebruiker probeerde aan te melden.

```powershell safe
$startTijd = (Get-Date).AddHours(-4)

# Sessielevenscyclus en verbrekingsredenen op de RD Session Host ophalen
Get-WinEvent -FilterHashtable @{
    LogName   = "Microsoft-Windows-TerminalServices-LocalSessionManager/Operational"
    Id        = 21, 23, 24, 25, 39, 40
    StartTime = $startTijd
} -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message |
    Format-Table -Wrap
```

Zoek vervolgens op een specifieke gebruikersnaam in het RemoteConnectionManager-logboek om het bron-IP-adres en eventuele mislukte pogingen te herleiden, en controleer direct op fouten richting de Connection Broker.

```powershell safe
$gebruiker = "j.devries"
$startTijd = (Get-Date).AddHours(-4)

# Netwerkauthenticaties voor een specifieke gebruiker filteren
Get-WinEvent -FilterHashtable @{
    LogName   = "Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational"
    Id        = 1149
    StartTime = $startTijd
} -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match $gebruiker } |
    Select-Object TimeCreated, Id, Message

# Controleer op fouten tussen Session Host en Connection Broker
Get-WinEvent -FilterHashtable @{
    LogName   = "Microsoft-Windows-TerminalServices-SessionBroker-Client/Operational"
    Level     = 2, 3
    StartTime = $startTijd
} -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Als de gebruiker via RD Gateway verbindt en de toegang wordt geweigerd, controleer je het RD Gateway-logboek op de Gateway-server (`SRV-RDGW01`).

```powershell safe
Invoke-Command -ComputerName "SRV-RDGW01.contoso.local" -ScriptBlock {
    Get-WinEvent -FilterHashtable @{
        LogName   = "Microsoft-Windows-TerminalServices-Gateway/Operational"
        Level     = 2, 3
        StartTime = (Get-Date).AddHours(-4)
    } -ErrorAction SilentlyContinue |
        Select-Object TimeCreated, Id, Message -First 10
}
```

## Voorbeeld

Onderstaande uitvoer op `SRV-RDSH01.contoso.local` toont hoe Event ID `40` een exacte verbrekingscode (`Reason Code: 2` = sessie verbroken door beheerder of idle timeout) blootlegt.

```text output
PS C:\> Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-TerminalServices-LocalSessionManager/Operational"; Id=24,40} -MaxEvents 2 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 15:14:09
Id          : 40
Message     : Session 14 has been disconnected, reason code 2.

TimeCreated : 9-12-2026 15:14:09
Id          : 24
Message     : Remote Desktop Services: Session has been disconnected:
              User: CONTOSO\j.devries
              Session ID: 14
              Source Network Address: 10.10.40.55
```

## Veelvoorkomende fouten

- **Alleen in het algemene `Application`- of `System`-logboek zoeken:** De meeste RDS-specifieke gebeurtenissen staan niet in `System`, maar dieper onder `Applications and Services Logs\Microsoft\Windows\TerminalServices-*`.
- **Event ID 1149 aanzien voor een geslaagde bureaubladaanmelding:** Event ID `1149` betekent alleen dat de netwerkauthenticatie (NLA) is gelukt, niet dat de gebruiker daadwerkelijk rechten heeft in de groep `Remote Desktop Users` of dat de sessie volledig is opgestart. Controleer altijd ook Event ID `21` en `22`.
- **Vergeten op de juiste server te kijken in een farm:** Bij een collectie met meerdere Session Hosts weet je soms niet op welke host de gebruiker landde. Vraag de actieve of verbroken sessie eerst op bij de Connection Broker met `Get-RDUserSession`.
- **Tijdsverschil tussen servers bemoeilijkt correlatie:** Als de klok van de RD Gateway en Session Host afwijken, sluiten timestamps in de logboeken niet op elkaar aan. Controleer tijdsynchronisatie met `w32tm /query /status`.

## Controle achteraf

Controleer na het oplossen van de oorzaak of de gebruiker een actieve sessie heeft en of er geen nieuwe foutmeldingen in het profiel- of sessielogboek verschijnen.

```powershell safe
quser
Get-WinEvent -FilterHashtable @{
    LogName   = "Microsoft-Windows-TerminalServices-LocalSessionManager/Operational"
    Id        = 21, 22
    StartTime = (Get-Date).AddMinutes(-15)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message -First 5
```

Bevestig in de uitvoer dat `quser` de status `Active` toont voor het geteste account en dat zowel Event ID `21` (logon) als Event ID `22` (shell start) zonder aansluitende Event ID `40` zijn geregistreerd.
