---
id: windows-server-rds-gateway-connection-broker
title: RDS Gateway en Connection Broker inrichten
category: windows-server
subcategory: Remote Desktop Services
description: Configureer RD Gateway voor veilige externe toegang via HTTPS en RD Connection Broker voor sessieverdeling over RD Session Hosts.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Remote Desktop Services, RD Gateway, RD Connection Broker, PowerShell]
tags: [rds, remote-desktop-services, rd-gateway, connection-broker, cap, rap, https-443, rdp, load-balancing, ssl-certificaat, windows-server, thuiswerken]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-server-rds-upd-fslogix-profielcontainers, adcs-enterprise-ca-concept-installatie, dns-server-zones-records, windows-server-iis-arr-reverse-proxy]
status: practice
errorcodes: []
source: Microsoft Learn - Remote Desktop Services architecture | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/welcome-to-rds | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer externe gebruikers veilig toegang moeten krijgen tot een Remote Desktop Services (RDS)-omgeving zonder poort `3389` direct op internet te openen. De **RD Gateway** kapselt RDP-verkeer in binnen HTTPS (poort `443`), terwijl de **RD Connection Broker** binnenkomende sessies verdeelt over meerdere Session Hosts en verbroken sessies terugkoppelt.

## Architectuur en kernonderdelen

| RDS-rol | Standaardpoort | Functie in de keten | Belangrijkste instelling |
| --- | --- | --- | --- |
| RD Gateway | TCP `443` / UDP `3391` | Beveiligde HTTPS-tunnel en beleidscontrole | CAP (wie mag verbinden) en RAP (waarmee) |
| RD Connection Broker | TCP `3389` / RPC | Sessieverdeling en herverbinden van gebruikers | Collecties, DNS round-robin en SQL HA |
| RD Session Host | TCP `3389` | Draait de desktop- of RemoteApp-sessies | Lid van een RDS-collectie |
| RD Web Access | TCP `443` | Webportaal voor `.rdp`-bestanden en feeds | Publiek vertrouwd TLS-certificaat |

> [!VERIFIEER] Controleer of het juiste aantal **RDS CALs** (Per User of Per Device) is geactiveerd op de RD Licensing-server; zonder geldige licenties stopt RDS na de grace period van 120 dagen.

## Stappenplan met PowerShell

### 1. Rollen installeren en deployment aanmaken

Voer onderstaande commando's uit op de beheerserver (`SRV-RDCB01.contoso.local`) nadat alle doelservers in Server Manager of via WinRM bereikbaar zijn.

```powershell change admin
# Benodigde RDS-rollen installeren via de RemoteDesktop-module
Import-Module RemoteDesktop

New-RDSessionDeployment `
    -ConnectionBroker "SRV-RDCB01.contoso.local" `
    -WebAccessServer "SRV-RDGW01.contoso.local" `
    -SessionHost @("SRV-RDSH01.contoso.local", "SRV-RDSH02.contoso.local")

# RD Gateway-rol toevoegen aan de bestaande deployment
Add-RDServer -Server "SRV-RDGW01.contoso.local" -Role RDS-GATEWAY `
    -ConnectionBroker "SRV-RDCB01.contoso.local" `
    -GatewayExternalFqdn "rds.contoso.nl"
```

### 2. TLS-certificaat koppelen en collectie aanmaken

Koppel een geldig TLS-certificaat (`.pfx`) aan zowel de Gateway als de Connection Broker zodat clients geen certificaatwaarschuwing krijgen.

```powershell change admin
$PfxPad = "C:\Certs\rds-contoso-nl.pfx"
$Wachtwoord = Read-Host -Prompt "Voer PFX-wachtwoord in" -AsSecureString

Set-RDCertificate -Role RDGateway -ImportPath $PfxPad -Password $Wachtwoord `
    -ConnectionBroker "SRV-RDCB01.contoso.local" -Force
Set-RDCertificate -Role RDPublishing -ImportPath $PfxPad -Password $Wachtwoord `
    -ConnectionBroker "SRV-RDCB01.contoso.local" -Force
Set-RDCertificate -Role RDRedirector -ImportPath $PfxPad -Password $Wachtwoord `
    -ConnectionBroker "SRV-RDCB01.contoso.local" -Force

# Sessiecollectie aanmaken over beide Session Hosts
New-RDSessionCollection -CollectionName "KantoorDesktop" `
    -SessionHost @("SRV-RDSH01.contoso.local", "SRV-RDSH02.contoso.local") `
    -ConnectionBroker "SRV-RDCB01.contoso.local"
```

### 3. CAP en RAP instellen op de RD Gateway

Met een **Connection Authorization Policy (CAP)** bepaal je welke AD-groepen via de Gateway mogen verbinden. Met een **Resource Authorization Policy (RAP)** beperk je tot welke interne servers zij mogen doorverbinden.

```powershell change admin
Import-Module RemoteDesktopServices

# CAP aanmaken voor de AD-groep GG-RDS-Gebruikers
New-Item -Path "RDS:\GatewayServer\CAP" -Name "CAP-Contoso-Gebruikers" `
    -UserGroups "CONTOSO\GG-RDS-Gebruikers" -AuthMethod 1

# RAP aanmaken die alleen verbinding toestaat naar de Session Host-groep
New-Item -Path "RDS:\GatewayServer\RAP" -Name "RAP-RDS-SessionHosts" `
    -UserGroups "CONTOSO\GG-RDS-Gebruikers" `
    -ComputerGroupType 1 -ComputerGroup "CONTOSO\GG-RDS-Hosts" `
    -PortNumbers "3389"
```

## Voorbeeld

Controleer na configuratie de gekoppelde servers en de status van de certificaten in de RDS-deployment:

```text output
PS C:\> Get-RDServer -ConnectionBroker "SRV-RDCB01.contoso.local"

Server                      Roles
------                      -----
SRV-RDCB01.contoso.local    {RDS-CONNECTION-BROKER}
SRV-RDGW01.contoso.local    {RDS-WEB-ACCESS, RDS-GATEWAY}
SRV-RDSH01.contoso.local    {RDS-RD-SERVER}
SRV-RDSH02.contoso.local    {RDS-RD-SERVER}

PS C:\> Get-RDCertificate -ConnectionBroker "SRV-RDCB01.contoso.local" | Format-Table Role, Level, Subject

Role            Level   Subject
----            -----   -------
RDGateway       Trusted CN=rds.contoso.nl
RDWebAccess     Trusted CN=rds.contoso.nl
RDRedirector    Trusted CN=rds.contoso.nl
RDPublishing    Trusted CN=rds.contoso.nl
```

## Veelvoorkomende fouten

- **Mismatch op FQDN in het certificaat:** De externe naam (`rds.contoso.nl`) moet exact in het `Subject` of `SAN`-veld van het certificaat staan, anders weigert de RDP-client de Gateway-verbinding.
- **RAP verwijst niet naar de computeraccountgroep:** Als een gebruiker wel door de CAP komt maar direct een fout krijgt bij het starten van de sessie, staan de Session Hosts vaak niet in de toegestane RAP-computergroep of wordt de interne FQDN niet opgelost.
- **UDP 3391 geblokkeerd zonder fallback:** Een firewall die UDP `3391` dropt of onjuist inspecteert kan haperingen of freezes veroorzaken; schakel tijdelijk UDP op de Gateway uit om te testen of TCP `443` stabiel blijft.
- **Enkelvoudige Connection Broker als SPOF:** Zonder High Availability met een SQL Server-database kunnen bij uitval van de Broker geen nieuwe sessies worden toegewezen.

## Controle achteraf

Test de externe verbinding vanaf een client buiten het netwerk en controleer de actieve Gateway-configuratie en sessies op de Broker:

```powershell safe
Get-RDDeploymentGatewayConfiguration -ConnectionBroker "SRV-RDCB01.contoso.local"
Get-RDUserSession -ConnectionBroker "SRV-RDCB01.contoso.local" | Format-Table UserName, HostServer, SessionState
```
---
id: windows-server-rds-upd-fslogix-profielcontainers
title: Gebruikersprofielen in RDS met UPD en FSLogix
category: windows-server
subcategory: Remote Desktop Services
description: Vergelijk User Profile Disks met FSLogix Profile Containers en richt een centrale VHDX-profielshare met GPO-instellingen in voor RDS-collecties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, FSLogix, User Profile Disks, SMB, GPO]
tags: [fslogix, upd, user-profile-disks, rds, profielcontainer, vhdx, smb-share, gpo, roaming-profiles, outlook-cache, windows-server, sessiehost]
wp: [B1-K1-W2, B1-K2-W2]
related: [windows-server-rds-gateway-connection-broker, fileserver-agdlp-smbshare, gpo-beheer-powershell, dfs-namespaces-en-replicatie]
status: practice
errorcodes: []
source: Microsoft Learn - FSLogix Profile Containers | https://learn.microsoft.com/en-us/fslogix/overview-what-is-fslogix | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding om gebruikersprofielen centraal op te slaan in een RDS-farm met meerdere Session Hosts. Omdat gebruikers steeds op een andere host kunnen landen, koppelt een profielcontainer bij het aanmelden een persoonlijke `.vhdx`-schijf aan over SMB, zodat bureaublad, instellingen en Microsoft 365-caches direct beschikbaar zijn.

## Vergelijking UPD en FSLogix

| Kenmerk | User Profile Disks (UPD) | FSLogix Profile Containers |
| --- | --- | --- |
| Configuratieplek | Per RDS-collectie via Server Manager of PowerShell | Via GPO (ADMX) of register op de Session Hosts |
| Ondersteuning M365 / OneDrive / Teams | Beperkt (vaak problemen met OST en Search) | Volledig ondersteund inclusief ODFC-containers |
| Replicatie en redundantie | Enkele SMB-pad per collectie | Ondersteunt Cloud Cache met meerdere SMB-locaties |
| Gelijktijdige sessies | Niet geschikt voor meerdere hosts tegelijk | Mogelijk met `ConcurrentUserSessions` / Read-Write diff |
| Aanbeveling in nieuwe omgevingen | Alleen voor eenvoudige, kleine RDS-farms | Standaardkeuze voor moderne RDS- en VDI-omgevingen |

> [!VERIFIEER] Controleer het licentierecht voor FSLogix: het gebruik is inbegrepen bij onder andere RDS CALs, Microsoft 365 E3/E5 en Windows Enterprise-licenties, maar voorwaarden kunnen per licentievorm wijzigen.

## SMB-profielshare en rechten inrichten

Gebruik op de fileserver (`SRV-FS01.contoso.local`) strikte NTFS-rechten zodat gebruikers alleen hun eigen profielmap kunnen openen.

```powershell change admin
# Map en SMB-share aanmaken voor FSLogix-profielen
New-Item -Path "D:\RDS-Profiles" -ItemType Directory -Force
New-SmbShare -Name "RDS-Profiles$" -Path "D:\RDS-Profiles" `
    -FullAccess "CONTOSO\Domain Admins" `
    -ChangeAccess "CONTOSO\GG-RDS-Gebruikers"

# Overerving uitschakelen en minimale NTFS-rechten instellen met icacls
icacls "D:\RDS-Profiles" /inheritance:r
icacls "D:\RDS-Profiles" /grant "SYSTEM:(OI)(CI)F"
icacls "D:\RDS-Profiles" /grant "CONTOSO\Domain Admins:(OI)(CI)F"
icacls "D:\RDS-Profiles" /grant "CREATOR OWNER:(OI)(CI)(IO)F"
icacls "D:\RDS-Profiles" /grant "CONTOSO\GG-RDS-Gebruikers:(M)"
```

## FSLogix configureren op Session Hosts

Installeer de FSLogix Apps Agent op elke RD Session Host en pas de instellingen bij voorkeur toe via een Group Policy Object (GPO) met de `fslogix.admx`-sjablonen. Voor een snelle test of basisinrichting kun je de sleutels via PowerShell zetten:

```powershell change admin
$RegPad = "HKLM:\SOFTWARE\FSLogix\Profiles"
New-Item -Path $RegPad -Force | Out-Null

# Profielcontainers activeren en pad naar de SMB-share opgeven
New-ItemProperty -Path $RegPad -Name "Enabled" -Value 1 -PropertyType DWord -Force
New-ItemProperty -Path $RegPad -Name "VHDLocations" -Value "\\SRV-FS01.contoso.local\RDS-Profiles$" -PropertyType MultiString -Force
New-ItemProperty -Path $RegPad -Name "VolumeType" -Value "VHDX" -PropertyType String -Force
New-ItemProperty -Path $RegPad -Name "SizeInMBs" -Value 30000 -PropertyType DWord -Force
New-ItemProperty -Path $RegPad -Name "IsDynamic" -Value 1 -PropertyType DWord -Force
New-ItemProperty -Path $RegPad -Name "FlipFlopProfileDirectoryName" -Value 1 -PropertyType DWord -Force
New-ItemProperty -Path $RegPad -Name "DeleteLocalProfileWhenVHDShouldApply" -Value 1 -PropertyType DWord -Force
```

Gebruik je toch **User Profile Disks (UPD)** in plaats van FSLogix, schakel UPD dan per collectie in (combineer UPD en FSLogix nooit tegelijk op dezelfde collectie):

```powershell change admin
Set-RDSessionCollectionConfiguration -CollectionName "KantoorDesktop" `
    -EnableUserProfileDisk -DiskPath "\\SRV-FS01.contoso.local\UPD$" `
    -MaxUserProfileDiskSizeGB 20 -ConnectionBroker "SRV-RDCB01.contoso.local"
```

## Voorbeeld

Controleer na het aanmelden van een testgebruiker (`j.devries`) of de VHDX-container correct is aangekoppeld op de Session Host:

```text output
PS C:\> frx list-redirects
[FSLogix] Profile container active for: CONTOSO\j.devries
VHD Path: \\SRV-FS01.contoso.local\RDS-Profiles$\j.devries_S-1-5-21-381920411-1024\Profile_j.devries.vhdx
Status  : Mounted (Read/Write)

PS C:\> Get-Disk | Where-Object FriendlyName -like "*Virtual Disk*" | Format-Table Number, FriendlyName, Size, OperationalStatus

Number FriendlyName                Size OperationalStatus
------ ------------                ---- -----------------
     2 Msft Virtual Disk    31457280000 Online
```

## Veelvoorkomende fouten

- **UPD en FSLogix tegelijk actief:** Beide technologieen proberen het gebruikersprofiel over te nemen, wat leidt tot tijdelijke profielen (`TEMP`) en aanmeldfouten.
- **Te ruime NTFS-rechten op de profielshare:** Als gebruikers `(OI)(CI)M` krijgen op de hoofdmap in plaats van `(M)` alleen op de hoofdmap met `CREATOR OWNER` op submappen, kunnen gebruikers elkaars VHDX-bestanden openen of verwijderen.
- **Geen antivirus-uitsluitingen:** Real-time scanning op `.vhdx`-bestanden op zowel de Session Host als de fileserver veroorzaakt trage aanmeldingen en vergrendelde containers.
- **Bestaand lokaal profiel blokkeert FSLogix:** Zonder `DeleteLocalProfileWhenVHDShouldApply = 1` valt een gebruiker terug op een oud lokaal profiel op de Session Host.

## Controle achteraf

Controleer de FSLogix-logboeken op de Session Host en de status van de service `frxsvc`:

```powershell safe
Get-Service -Name frxsvc
Get-WinEvent -LogName "Microsoft-FSLogix-Apps/Operational" -MaxEvents 10 | Format-Table TimeCreated, Id, Message -Wrap
```
---
id: windows-server-iis-request-filtering-headers
title: IIS beveiligen met Request Filtering en HTTP-headers
category: windows-server
subcategory: IIS & Webhosting
description: Hardening van IIS-websites door gevaarlijke extensies, HTTP-methoden en versieheaders te blokkeren en verplichte HTTP-beveiligingsheaders toe te voegen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [IIS, Windows Server, PowerShell, HTTP Security Headers, Web.config]
tags: [iis, request-filtering, security-headers, hsts, csp, x-frame-options, x-content-type-options, server-header, web-config, hardening, webserver, windows-server]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-server-iis-arr-reverse-proxy, adcs-enterprise-ca-concept-installatie, dns-server-zones-records, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn - IIS Request Filtering | https://learn.microsoft.com/en-us/iis/configuration/system.webserver/security/requestfiltering/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om een IIS-webserver (`SRV-WEB01.contoso.local`) te harden tegen veelvoorkomende webaanvallen zoals clickjacking, MIME-sniffing, pad-manipulatie en informatielekken. Met **Request Filtering** weiger je ongewenste verzoeken vroeg in de IIS-pipeline, en met **HTTP Response Headers** dwing je browserbeveiliging af.

## Overzicht van maatregelen

| Maatregel | Onderdeel in IIS | Beveiligingsdoel |
| --- | --- | --- |
| `removeServerHeader="true"` | Request Filtering | Verbergt de `Server: Microsoft-IIS/10.0` banner |
| `X-Powered-By` verwijderen | HTTP Response Headers | Voorkomt lekken van framework-informatie (`ASP.NET`) |
| `Strict-Transport-Security` | HSTS / Response Headers | Dwingt browsers om altijd HTTPS te gebruiken |
| `X-Content-Type-Options: nosniff` | HTTP Response Headers | Voorkomt dat browsers bestanden verkeerd interpreteren |
| `X-Frame-Options: SAMEORIGIN` | HTTP Response Headers | Beschermt tegen clickjacking in iframes |
| `Content-Security-Policy` | HTTP Response Headers | Beperkt toegestane bronnen voor scripts en stijlen |
| `requestLimits` en `verbs` | Request Filtering | Blokkeert te grote uploads en onnodige methoden zoals `TRACE` |

> [!VERIFIEER] De optie `removeServerHeader` in `requestFiltering` is beschikbaar vanaf IIS 10.0 (Windows Server 2016 en nieuwer); oudere versies vereisen URL Rewrite-regels.

## Hardening toepassen via PowerShell

Gebruik de `WebAdministration`-module om Request Filtering en HTTP-headers consistent in te stellen op de site `IntranetPortaal`.

```powershell change admin
Import-Module WebAdministration
$SitePad = "IIS:\Sites\IntranetPortaal"

# 1. Server-header verbergen en request-limieten aanscherpen (max 10 MB)
Set-WebConfigurationProperty -PSPath $SitePad `
    -Filter "system.webServer/security/requestFiltering" `
    -Name "removeServerHeader" -Value $true

Set-WebConfigurationProperty -PSPath $SitePad `
    -Filter "system.webServer/security/requestFiltering/requestLimits" `
    -Name "maxAllowedContentLength" -Value 10485760

# 2. Ongewenste HTTP-methoden (TRACE, TRACK) en extensies (.config, .bak) blokkeren
Add-WebConfigurationProperty -PSPath $SitePad `
    -Filter "system.webServer/security/requestFiltering/verbs" `
    -Name "." -Value @{ verb = "TRACE"; allowed = "false" }

Add-WebConfigurationProperty -PSPath $SitePad `
    -Filter "system.webServer/security/requestFiltering/fileExtensions" `
    -Name "." -Value @{ fileExtension = ".bak"; allowed = "false" }

# 3. X-Powered-By verwijderen en beveiligingsheaders toevoegen
Remove-WebConfigurationProperty -PSPath $SitePad `
    -Filter "system.webServer/httpProtocol/customHeaders" `
    -Name "." -AtElement @{ name = "X-Powered-By" }

$Headers = @(
    @{ name = "X-Frame-Options"; value = "SAMEORIGIN" },
    @{ name = "X-Content-Type-Options"; value = "nosniff" },
    @{ name = "Referrer-Policy"; value = "strict-origin-when-cross-origin" },
    @{ name = "Strict-Transport-Security"; value = "max-age=31536000; includeSubDomains" },
    @{ name = "Content-Security-Policy"; value = "default-src 'self'; object-src 'none'; frame-ancestors 'self'" }
)

foreach ($Header in $Headers) {
    Add-WebConfigurationProperty -PSPath $SitePad `
        -Filter "system.webServer/httpProtocol/customHeaders" `
        -Name "." -Value $Header
}
```

## Equivalent in web.config

Je kunt dezelfde instellingen ook rechtstreeks als configuratieblok in `web.config` opnemen voor versiebeheer:

```xml change admin
<system.webServer>
  <security>
    <requestFiltering removeServerHeader="true">
      <requestLimits maxAllowedContentLength="10485760" />
      <verbs>
        <add verb="TRACE" allowed="false" />
      </verbs>
      <fileExtensions>
        <add fileExtension=".bak" allowed="false" />
      </fileExtensions>
    </requestFiltering>
  </security>
  <httpProtocol>
    <customHeaders>
      <remove name="X-Powered-By" />
      <add name="X-Frame-Options" value="SAMEORIGIN" />
      <add name="X-Content-Type-Options" value="nosniff" />
      <add name="Strict-Transport-Security" value="max-age=31536000; includeSubDomains" />
    </customHeaders>
  </httpProtocol>
</system.webServer>
```

## Voorbeeld

Verifieer de teruggestuurde HTTP-headers met een `HEAD`-verzoek via PowerShell:

```text output
PS C:\> (Invoke-WebRequest -Uri "https://intranet.contoso.local" -Method Head).Headers

Key                       Value
---                       -----
Strict-Transport-Security {max-age=31536000; includeSubDomains}
X-Frame-Options           {SAMEORIGIN}
X-Content-Type-Options    {nosniff}
Referrer-Policy           {strict-origin-when-cross-origin}
Content-Security-Policy   {default-src 'self'; object-src 'none'; frame-ancestors 'self'}
Date                      {Wed, 02 Dec 2026 10:15:22 GMT}
```

## Veelvoorkomende fouten

- **Dubbele headers in web.config en op serverniveau:** Als een header zowel op IIS-serverniveau als in `web.config` wordt toegevoegd, ontstaat een HTTP `500.19`-fout; gebruik eerst `<remove name="..." />` in `web.config`.
- **Te strenge Content-Security-Policy breekt scripts:** Een strakke `default-src 'self'` blokkeert inline scripts en externe CDN's; test wijzigingen eerst met `Content-Security-Policy-Report-Only`.
- **HSTS inschakelen zonder geldig HTTPS-certificaat:** Zodra browsers HSTS cachen, weigeren zij onversleuteld HTTP en zelfondertekende certificaten totdat `max-age` verloopt.
- **Uploadlimiet te laag voor webapplicaties:** Een te lage `maxAllowedContentLength` veroorzaakt HTTP `404.13`-fouten bij legitieme bestandsuploads.

## Controle achteraf

Controleer zowel de actieve headers als de afwijzing van een verboden `TRACE`-verzoek (verwachte statuscode `404.6` of `405`):

```powershell safe
Invoke-WebRequest -Uri "https://intranet.contoso.local" -Method Head | Select-Object StatusCode, Headers
Get-WebConfigurationProperty -PSPath "IIS:\Sites\IntranetPortaal" `
    -Filter "system.webServer/security/requestFiltering" -Name "removeServerHeader"
```
---
id: windows-server-iis-arr-reverse-proxy
title: IIS als Reverse Proxy met ARR en URL Rewrite
category: windows-server
subcategory: IIS & Webhosting
description: Richt IIS met Application Request Routing (ARR) en URL Rewrite in als reverse proxy voor interne webapplicaties inclusief SSL-offloading en X-Forwarded-headers.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [IIS, Application Request Routing, URL Rewrite, Windows Server, HTTPS]
tags: [iis, arr, application-request-routing, url-rewrite, reverse-proxy, ssl-offloading, web-farm, x-forwarded-for, backend, web-config, windows-server]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-server-iis-request-filtering-headers, dns-server-zones-records, adcs-enterprise-ca-concept-installatie, windows-server-rds-gateway-connection-broker]
status: practice
errorcodes: []
source: Microsoft Learn - Application Request Routing | https://learn.microsoft.com/en-us/iis/extensions/configuring-application-request-routing-arr/creating-a-forward-proxy-using-application-request-routing | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik IIS als **reverse proxy** wanneer je interne webapplicaties (bijvoorbeeld een Node.js-, Docker- of API-dienst op poort `8080`) via een centrale HTTPS-ingang op poort `443` wilt publiceren. De reverse proxy handelt TLS-certificaten af (**SSL-offloading**), verbergt interne serveradressen en kan verkeer over meerdere backends verdelen.

## Componenten en verkeersstroom

| Onderdeel | Rol in de reverse proxy | Typische instelling |
| --- | --- | --- |
| IIS Site (Front-end) | Ontvangt HTTPS-verkeer op poort `443` | Binding op `app.contoso.nl` met TLS-certificaat |
| URL Rewrite Module | Herschrijft en stuurt verzoeken door op basis van patronen | Inbound rule naar `http://10.20.10.25:8080/{R:1}` |
| Application Request Routing (ARR) | Activeert proxy-functionaliteit en backend-routing | `proxy enabled="true"` op serverniveau |
| Server Variables | Geeft client- en protocolinfo door aan de backend | `HTTP_X_FORWARDED_PROTO` en `HTTP_X_FORWARDED_HOST` |

> [!VERIFIEER] Zowel **URL Rewrite 2.1** als **Application Request Routing 3.0** zijn losse IIS-extensies van Microsoft en maken geen standaard onderdeel uit van `Install-WindowsFeature Web-Server`.

## Configuratie in 3 stappen

### 1. ARR Proxy inschakelen op serverniveau

Installeer eerst URL Rewrite en ARR 3.0 op `SRV-PROXY01.contoso.local`. Schakel daarna de proxy-functie in en sta benodigde servervariabelen toe zodat de backend weet dat het oorspronkelijke verzoek via HTTPS binnenkwam.

```powershell change admin
Import-Module WebAdministration

# ARR proxy-functionaliteit activeren op serverniveau
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.webServer/proxy" -Name "enabled" -Value $true

# Host-header behouden optioneel inschakelen als de backend de publieke naam verwacht
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.webServer/proxy" -Name "preserveHostHeader" -Value $true

# Servervariabelen vrijgeven voor URL Rewrite op de site AppProxy
Add-WebConfigurationProperty -PSPath "IIS:\Sites\AppProxy" `
    -Filter "system.webServer/rewrite/allowedServerVariables" `
    -Name "." -Value @{ name = "HTTP_X_FORWARDED_PROTO" }

Add-WebConfigurationProperty -PSPath "IIS:\Sites\AppProxy" `
    -Filter "system.webServer/rewrite/allowedServerVariables" `
    -Name "." -Value @{ name = "HTTP_X_FORWARDED_HOST" }
```

### 2. Reverse proxy-regel in web.config plaatsen

Plaats onderstaande configuratie in `C:\inetpub\AppProxy\web.config`. Alle HTTPS-verzoeken op `https://app.contoso.nl` worden doorgestuurd naar de interne applicatieserver `10.20.10.25:8080`, terwijl HTTP automatisch wordt omgeleid naar HTTPS.

```xml change admin
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="Redirect-HTTP-na-HTTPS" stopProcessing="true">
          <match url="(.*)" />
          <conditions>
            <add input="{HTTPS}" pattern="off" ignoreCase="true" />
          </conditions>
          <action type="Redirect" url="https://{HTTP_HOST}/{R:1}" redirectType="Permanent" />
        </rule>
        <rule name="ReverseProxy-InterneApp" stopProcessing="true">
          <match url="(.*)" />
          <serverVariables>
            <set name="HTTP_X_FORWARDED_PROTO" value="https" />
            <set name="HTTP_X_FORWARDED_HOST" value="{HTTP_HOST}" />
          </serverVariables>
          <action type="Rewrite" url="http://10.20.10.25:8080/{R:1}" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

### 3. Timeout en buffering afstemmen

Voor trage API-aanroepen of grote rapporten kun je de ARR-timeout (standaard 120 seconden) aanpassen:

```powershell change admin
Set-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" `
    -Filter "system.webServer/proxy" -Name "timeout" -Value "00:03:00"
```

## Voorbeeld

Controleer na het testen via de proxy zowel de HTTP-respons als het IIS-logboek op `SRV-PROXY01`:

```text output
PS C:\> Invoke-WebRequest -Uri "https://app.contoso.nl/api/health" -UseBasicParsing

StatusCode        : 200
StatusDescription : OK
Content           : {"status":"healthy","backend":"SRV-APP01","forwardedProto":"https"}
Headers           : {[Content-Type, application/json], [Date, Wed, 02 Dec 2026 10:28:11 GMT]}
```

## Veelvoorkomende fouten

- **HTTP `502.3 Bad Gateway`:** De backend op `10.20.10.25:8080` is niet bereikbaar vanaf de IIS-server, luistert alleen op `localhost`, of reageert trager dan de ingestelde ARR-timeout.
- **HTTP `500.50` bij het zetten van headers:** De gebruikte variabelen (`HTTP_X_FORWARDED_PROTO`) zijn niet eerst toegevoegd aan `allowedServerVariables`.
- **Interne links of redirects breken:** Als de backend zelf `http://10.20.10.25:8080` in `Location`-headers terugstuurt, moet de backend vertrouwen op `X-Forwarded-Host`/`X-Forwarded-Proto` of moet een outbound rewrite-regel in IIS worden toegevoegd.
- **ARR-proxy uitgeschakeld:** Zonder `proxy enabled="true"` geeft URL Rewrite een `404`-fout in plaats van het verzoek extern door te sturen.

## Controle achteraf

Verifieer de proxy-instellingen op serverniveau en test de bereikbaarheid van de backend vanaf de IIS-server:

```powershell safe
Get-WebConfigurationProperty -PSPath "MACHINE/WEBROOT/APPHOST" -Filter "system.webServer/proxy" -Name "enabled"
Test-NetConnection -ComputerName "10.20.10.25" -Port 8080
```
---
id: windows-server-adcs-crl-ocsp-intrekking
title: AD CS certificaatintrekking met CRL en OCSP
category: windows-server
subcategory: AD CS & PKI
description: Richt certificaatintrekking in binnen Active Directory Certificate Services via HTTP CDP-locaties, CRL-publicatie en een OCSP Online Responder.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [AD CS, PKI, CRL, OCSP, Certutil]
tags: [adcs, pki, crl, cdp, ocsp, aia, certificaatintrekking, revocation, certutil, online-responder, pkiview, windows-server]
wp: [B1-K1-W2, B1-K2-W2, B1-K3-W1]
related: [adcs-enterprise-ca-concept-installatie, windows-server-iis-request-filtering-headers, dns-server-zones-records, ad-replicatie-repadmin-dcdiag]
status: practice
errorcodes: []
source: Microsoft Learn - Active Directory Certificate Services | https://learn.microsoft.com/en-us/windows-server/networking/core-network-guide/cncg/server-certs/server-certificate-deployment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om binnen Active Directory Certificate Services (AD CS) betrouwbaar te controleren of een uitgegeven certificaat voortijdig is ingetrokken. Clients en servers gebruiken hiervoor een **Certificate Revocation List (CRL)** op een **CDP** (CRL Distribution Point) of een real-time statuscontrole via **OCSP** (Online Certificate Status Protocol).

## Vergelijking CRL en OCSP

| Eigenschap | CRL via HTTP CDP | OCSP (Online Responder) |
| --- | --- | --- |
| Werking | Client downloadt periodiek de volledige intrekkingslijst | Client vraagt status op van 1 specifiek serienummer |
| Protocol | HTTP (geen HTTPS, om kip-ei-problemen te voorkomen) | HTTP op poort `80` (antwoorden worden digitaal ondertekend) |
| Actualiteit | Afhankelijk van Base/Delta CRL-publicatie-interval | Vrijwel direct na intrekking en nieuwe CRL-verversing |
| Schaalbaarheid | Eenvoudig, maar grote lijsten bij veel intrekkingen | Zeer licht netwerkverkeer, ideaal voor grote omgevingen |
| Locatie in certificaat | Extensie `CRL Distribution Points` (CDP) | Extensie `Authority Information Access` (AIA) |

> [!VERIFIEER] Gebruik voor CDP- en OCSP-URL's altijd **HTTP** (niet HTTPS) en een stabiele DNS-alias zoals `pki.contoso.local`, omdat een client geen HTTPS-certificaat kan valideren als de intrekkingslijst zelf achter HTTPS staat.

## HTTP CDP en AIA configureren op de CA

Maak op de webserver (`SRV-PKI01.contoso.local`) een IIS-map `CertEnroll` aan met **Double Escaping** ingeschakeld (nodig voor Delta CRL's met een `+`-teken in de bestandsnaam) en publiceer daarna de paden vanaf de CA (`SRV-CA01.contoso.local`).

```powershell change admin
# Op SRV-PKI01: map aanmaken en Double Escaping toestaan op de IIS-map CertEnroll
New-Item -Path "C:\inetpub\wwwroot\CertEnroll" -ItemType Directory -Force
Set-WebConfigurationProperty -PSPath "IIS:\Sites\Default Web Site\CertEnroll" `
    -Filter "system.webServer/security/requestFiltering" `
    -Name "allowDoubleEscaping" -Value $true
```

Voer vervolgens de CDP- en AIA-configuratie uit op de Issuing CA (`SRV-CA01.contoso.local`):

```cmd change admin
REM HTTP CDP-locatie toevoegen zodat nieuwe certificaten naar pki.contoso.local verwijzen
certutil -setreg CA\CRLPublicationURLs "1:C:\Windows\System32\CertSrv\CertEnroll\%3%8%9.crl\n65:\\SRV-PKI01.contoso.local\CertEnroll$\%3%8%9.crl\n6:http://pki.contoso.local/CertEnroll/%3%8%9.crl"

REM OCSP-locatie toevoegen aan de AIA-extensie (vlag 32 = opnemen in OCSP-extensie)
certutil -setreg CA\CACertPublicationURLs "1:C:\Windows\System32\CertSrv\CertEnroll\%1_%3%4.crt\n2:http://pki.contoso.local/CertEnroll/%1_%3%4.crt\n32:http://pki.contoso.local/ocsp"

REM Base CRL (1 week) en Delta CRL (1 dag) instellen en CA herstarten
certutil -setreg CA\CRLPeriodUnits 1
certutil -setreg CA\CRLPeriod "Weeks"
certutil -setreg CA\CRLDeltaPeriodUnits 1
certutil -setreg CA\CRLDeltaPeriod "Days"
net stop certsvc && net start certsvc
certutil -crl
```

## OCSP Online Responder inrichten

1. Installeer de rol **Online Responder** (`ADCS-Online-Cert`) op `SRV-PKI01.contoso.local`.
2. Geef het computeraccount `CONTOSO\SRV-PKI01$` op de Enterprise CA het recht **Enroll** en **Autoenroll** op het sjabloon **OCSP Response Signing** en publiceer dit sjabloon op de CA.
3. Open **Online Responder Management** (`ocsp.msc`), maak een **Revocation Configuration** aan, kies het CA-certificaat van `Contoso-Issuing-CA` en koppel het sjabloon `OCSP Response Signing`.

## Certificaat intrekken en nieuwe CRL publiceren

```cmd change admin
REM Certificaat intrekken op basis van serienummer (reden 1 = Key Compromise)
certutil -revoke 610000001a4f8b92c000000000001a 1

REM Direct een nieuwe Delta/Base CRL publiceren
certutil -crl
```

## Voorbeeld

Test vanaf een domeinclient of zowel de CRL-keten als de OCSP-responder een geldig antwoord geven voor een geexporteerd certificaat (`web-server.cer`):

```text output
C:\> certutil -verify -urlfetch C:\Temp\web-server.cer

Issuer:
    CN=Contoso-Issuing-CA, DC=contoso, DC=local
Subject:
    CN=intranet.contoso.local
  ----------------  Certificate CDP  ----------------
  Verified "Base CRL (42)" Time: 0.04s
    [0.0] http://pki.contoso.local/CertEnroll/Contoso-Issuing-CA.crl
  Verified "Delta CRL (42)" Time: 0.03s
    [0.0.0] http://pki.contoso.local/CertEnroll/Contoso-Issuing-CA+.crl
  ----------------  Certificate OCSP  ----------------
  Verified "OCSP" Time: 0.05s
    [0.0] http://pki.contoso.local/ocsp
Leaf certificate revocation check passed
CertUtil: -verify command completed successfully.
```

## Veelvoorkomende fouten

- **Delta CRL geeft HTTP `404.11` op IIS:** Delta CRL-bestanden bevatten een `+`-teken; zonder `allowDoubleEscaping="true"` blokkeert IIS Request Filtering het bestand.
- **Verlopen Base CRL na uitval of verkeerde rechten:** Als het computeraccount van de CA geen schrijfrechten heeft op `\\SRV-PKI01.contoso.local\CertEnroll$`, mislukt `certutil -crl` en weigeren clients na verloop van tijd alle certificaten (`CRYPT_E_REVOCATION_OFFLINE`).
- **Oude certificaten krijgen geen nieuwe CDP/OCSP-URL:** Wijzigingen in CDP/AIA gelden alleen voor nieuw uitgegeven certificaten; bestaande certificaten moeten opnieuw worden aangevraagd (re-enroll).
- **OCSP-signingcertificaat niet automatisch vernieuwd:** Controleer in `ocsp.msc` of de Revocation Configuration de status `Working` heeft en een geldig `OCSP Response Signing`-certificaat toont.

## Controle achteraf

Open `pkiview.msc` op een beheerwerkstation of controleer met `certutil` of alle CDP- en OCSP-eindpunten de status `OK` en een geldige verloopdatum hebben:

```cmd safe
certutil -URL http://pki.contoso.local/CertEnroll/Contoso-Issuing-CA.crl
certutil -getreg CA\CRLPublicationURLs
```
