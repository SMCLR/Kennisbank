---
id: windows-server-fileserver-abe-access-based-enumeration
title: File Server Access-Based Enumeration (ABE) configureren
category: windows-server
subcategory: Bestandsservices
description: Legt uit hoe je Access-Based Enumeration (ABE) inschakelt op SMB-shares en DFS Namespaces om mappen zonder leesrechten te verbergen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, SMB, NTFS, PowerShell, DFS Namespaces]
tags: [abe, access-based enumeration, smb, share, fileserver, ntfs, rechten, mapzichtbaarheid, folderenum, bestandsserver, windows-server, privacy]
wp: [B1-K1-W2, B1-K2-W1]
related: [windows-server-smb-share-versus-ntfs-effectieve-rechten, fileserver-agdlp-smbshare, dfs-namespaces-en-replicatie, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn - Enable Access-based Enumeration | https://learn.microsoft.com/en-us/windows-server/storage/dfs-namespaces/enable-access-based-enumeration-on-a-namespace | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Access-Based Enumeration (ABE) verbergt bestanden en mappen op een Windows Server-fileserver voor gebruikers die er geen NTFS-leesrechten (`Read` of `List Folder Contents`) op hebben. Je gebruikt ABE bij gedeelde afdelingsmappen, homedirectories en DFS Namespaces om overzicht te houden en gevoelige mapnamen (zoals `Directie` of `HR-Salarissen`) niet zichtbaar te maken voor onbevoegde medewerkers.

## Werking en configuratieopties

ABE evalueert per mapverzoek de daadwerkelijke NTFS-ACL van de aangemelde gebruiker. Alleen objecten waarop de gebruiker minstens lees- of lijsttoegang heeft, verschijnen in Windows Verkenner.

| Instelling | Bereik | PowerShell-parameter | Gedrag |
| :--- | :--- | :--- | :--- |
| `AccessBased` | SMB-share | `FolderEnumerationMode AccessBased` | Verbergt mappen/bestanden zonder NTFS-leesrechten |
| `Unrestricted` | SMB-share | `FolderEnumerationMode Unrestricted` | Standaardgedrag; alle mapnamen zijn zichtbaar |
| `EnableAccessBasedEnumeration` | DFS Namespace | `-EnableAccessBasedEnumeration $true` | Past ABE toe op DFS-mappen binnen de namespace |
| `Set-DfsnFolderTarget` / ACL | DFS-map | `Grant-DfsnAccess` | Beperkt zichtbaarheid van een specifieke DFS-link |

### ABE inschakelen op een SMB-share

Gebruik de `SmbShare`-module op de bestandsserver (`SRV-FS01`) om een nieuwe share direct met ABE aan te maken of een bestaande share aan te passen.

```powershell change admin
# Nieuwe SMB-share met ABE inschakelen
New-SmbShare -Name "Afdelingen" -Path "D:\Shares\Afdelingen" `
  -ChangeAccess "Authenticated Users" `
  -FolderEnumerationMode AccessBased

# ABE inschakelen op een bestaande SMB-share
Set-SmbShare -Name "Afdelingen" -FolderEnumerationMode AccessBased -Force
```

### ABE inschakelen op een DFS Namespace

Wanneer gebruikers via een DFS-pad zoals `\\contoso.local\Data` werken, moet ABE apart worden geactiveerd op de DFS-root en eventueel op de onderliggende SMB-shares.

```powershell change admin
# ABE inschakelen op een domein-gebaseerde DFS Namespace
Set-DfsnRoot -Path "\\contoso.local\Data" -EnableAccessBasedEnumeration $true

# Rechten op een specifieke DFS-map beheren (alleen groep GG_HR ziet de map)
Set-DfsnFolder -Path "\\contoso.local\Data\HR" -EnableTargetFailback $true
Grant-DfsnAccess -Path "\\contoso.local\Data\HR" -AccountName "CONTOSO\GG_HR"
```

> [!VERIFIEER] De optie voor ABE in een DFS Namespace vereist een Windows Server 2008-modus domein-namespace (of hoger). Controleer vooraf met `Get-DfsnRoot` of `Type` gelijk is aan `Domain V2`.

## Voorbeeld

Op fileserver `SRV-FS01` (`10.20.10.15`) wordt de share `Afdelingen` gecontroleerd nadat ABE is geactiveerd voor het domein `contoso.local`.

```powershell safe
Get-SmbShare -Name "Afdelingen" | Select-Object Name, Path, FolderEnumerationMode, ShareState
```

```text output
Name       Path                FolderEnumerationMode ShareState
----       ----                --------------------- ----------
Afdelingen D:\Shares\Afdelingen AccessBased           Online
```

Gebruiker `contoso.local\m.bakker` (alleen lid van `GG_Verkoop`) opent `\\SRV-FS01\Afdelingen` en ziet uitsluitend `Verkoop`, terwijl `Financien` en `HR` verborgen blijven.

## Veelvoorkomende fouten

- **ABE verwarren met beveiliging**: ABE verbergt alleen mapnamen in de weergave. Zonder correcte NTFS-rechten (en het uitschakelen van overerving waar nodig) blijft data alsnog bereikbaar via het directe pad.
- **Alleen op de DFS Namespace aanzetten en niet op de SMB-share**: Als gebruikers rechtstreeks `\\SRV-FS01\Afdelingen` openen, werkt DFS-ABE niet; activeer ABE ook op de onderliggende SMB-share.
- **Prestatieproblemen bij zeer grote mappen**: In mappen met tienduizenden submappen moet de server per map de NTFS-ACL controleren, wat extra CPU-belasting op de fileserver veroorzaakt.
- **Standaard `Users`-leestoegang vergeten te verwijderen**: Zolang de ingebouwde groep `BUILTIN\Users` geërfde leesrechten behoudt op submappen, blijft elke map ondanks ABE zichtbaar voor iedereen.

## Controle achteraf

Controleer de status op alle shares op de server en test met een standaard domeinaccount zonder beheerrechten.

```powershell safe
# Alle niet-standaard shares en hun ABE-status tonen
Get-SmbShare -Special $false | Format-Table Name, Path, FolderEnumerationMode -AutoSize
```

Log vervolgens in als een testgebruiker uit één afdeling op een werkstation, navigeer naar `\\SRV-FS01\Afdelingen` en bevestig dat submappen van andere afdelingen niet worden getoond.
---
id: windows-server-smb-share-versus-ntfs-effectieve-rechten
title: SMB-share versus NTFS-rechten en effectieve toegang berekenen
category: windows-server
subcategory: Bestandsservices
description: Verklaart hoe SMB-share-rechten en NTFS-rechten samen de effectieve toegang bepalen en hoe je ze volgens best practices inricht.
kind: reference
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, SMB, NTFS, Active Directory, PowerShell]
tags: [smb, ntfs, share-rechten, effectieve-rechten, effective-access, agdlp, acl, permissies, fileserver, icacls, deny, bestandsrechten]
wp: [B1-K1-W2, B1-K2-W1, B1-K3-W1]
related: [windows-server-fileserver-abe-access-based-enumeration, fileserver-agdlp-smbshare, ad-gebruikers-groepen-powershell, dfs-namespaces-en-replicatie]
status: general
errorcodes: []
source: Microsoft Learn - SMB Overview and File Permissions | https://learn.microsoft.com/en-us/windows-server/storage/file-server/file-server-smb-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij gedeelde mappen op Windows Server werken twee rechtenlagen samen: SMB-share-rechten en NTFS-rechten. Dit referentieartikel helpt je om effectieve toegang foutloos te berekenen bij ontwerp, implementatie en troubleshooting van toegangsfouten (`Access Denied`).

## Rekenregels voor effectieve rechten

Om de uiteindelijke toegang van een gebruiker over het netwerk te bepalen, pas je deze vaste volgorde toe:

1. **Per laag cumulatief (`Allow`)**: Alle `Allow`-rechten van de gebruiker en al zijn groepslidmaatschappen worden binnen SMB en binnen NTFS bij elkaar opgeteld.
2. **Expliciet `Deny` wint altijd**: Een expliciete `Deny` op een gebruiker of één van zijn groepen heft elk `Allow`-recht binnen die laag op.
3. **Meest restrictieve laag wint**: Over het netwerk geldt de strengste uitkomst van SMB-share-rechten versus NTFS-rechten. Lokaal (direct op de server) gelden uitsluitend NTFS-rechten.

| Scenario | SMB-share (cumulatief) | NTFS-rechten (cumulatief) | Effectief via netwerk | Effectief lokaal |
| :--- | :--- | :--- | :--- | :--- |
| Best practice AGDLP | `Change` (Authenticated Users) | `Modify` (`DL_Projecten_RW`) | `Modify` (geen rechten wijzigen) | `Modify` |
| Te strenge share | `Read` | `Full Control` | `Read` | `Full Control` |
| Te strenge NTFS | `Full Control` | `Read & Execute` | `Read & Execute` | `Read & Execute` |
| Groep met Deny | `Change` | `Modify` + `Deny Write` | `Read & Execute` | `Read & Execute` |

### Aanbevolen inrichting (Best Practice)

Houd SMB-share-rechten eenvoudig en regel het fijnmazige beheer volledig op NTFS-niveau volgens AGDLP.

```powershell change admin
# Share aanmaken: Authenticated Users krijgt Change, Administrators krijgt Full
New-SmbShare -Name "Projecten" -Path "D:\Shares\Projecten" `
  -ChangeAccess "Authenticated Users" `
  -FullAccess "CONTOSO\Domain Admins" `
  -FolderEnumerationMode AccessBased
```

```powershell safe
# Beide lagen snel uitlezen voor een gedeelde map
Get-SmbShareAccess -Name "Projecten"
icacls "D:\Shares\Projecten"
```

> [!VERIFIEER] In omgevingen waar gebruikers via de share zelf NTFS-eigenaarschap of machtigingen mogen beheren, is `Full Control` op de share nodig in plaats van `Change`. Voor reguliere afdelingsshares volstaat `Change`.

## Voorbeeld

Op fileserver `SRV-FS01` (`10.20.10.15`) in domein `contoso.local` meldt gebruiker `j.devries` dat hij geen bestanden kan opslaan in `\\SRV-FS01\Projecten`. Onderstaande controle toont de oorzaak.

```powershell safe
Get-SmbShareAccess -Name "Projecten" | Format-Table AccountName, AccessControlType, AccessRight -AutoSize
icacls "D:\Shares\Projecten"
```

```text output
AccountName          AccessControlType AccessRight
-----------          ----------------- -----------
Everyone             Allow             Read
CONTOSO\Domain Admins Allow            Full

D:\Shares\Projecten NT AUTHORITY\SYSTEM:(OI)(CI)(F)
                    BUILTIN\Administrators:(OI)(CI)(F)
                    CONTOSO\DL_Projecten_RW:(OI)(CI)(M)
```

Hoewel `j.devries` via `DL_Projecten_RW` NTFS-`Modify` (`M`) heeft, blokkeert het SMB-share-recht `Everyone: Read` alle schrijfacties over het netwerk. De effectieve toegang is daardoor slechts `Read`.

## Veelvoorkomende fouten

- **Standaard `Everyone: Read` laten staan op de share**: Nieuwe shares gemaakt via PowerShell zonder `-ChangeAccess` of `-FullAccess` geven vaak te weinig share-rechten, waardoor NTFS-`Modify` niet werkt.
- **Groepen direct rechten geven in plaats van AGDLP**: Losse gebruikersaccounts op NTFS-ACL's maken beheer onoverzichtelijk en foutgevoelig bij functiewisselingen.
- **Onnodig `Deny` inzetten**: `Deny` veroorzaakt lastig te debuggen blokkades wanneer een gebruiker lid is van meerdere groepen; het weglaten van `Allow` is vrijwel altijd beter.
- **Vergeten dat lokaal inloggen SMB omzeilt**: Een gebruiker met RDP-toegang tot de server krijgt lokaal alleen te maken met NTFS-rechten en niet met share-beperkingen.
- **Groepslidmaatschap net gewijzigd**: Het toegangstoken van de gebruiker bevat de nieuwe groep pas na opnieuw aanmelden (of opnieuw verbinden met de share).
- **Share wijst naar een andere map dan je denkt**: Controleer het pad met `Get-SmbShare -Name Projecten | Select-Object Path` voordat je NTFS-rechten gaat aanpassen. Met `Get-SmbSession` en `Get-SmbOpenFile` zie je wie verbonden is en welke bestanden open staan.

## Controle achteraf

Pas het SMB-share-recht aan en verifieer de effectieve rechten via PowerShell en Windows Verkenner (`Eigenschappen` → `Beveiliging` → `Geavanceerd` → tabblad `Effectieve toegang`).

```powershell change admin
# Vervang Read door Change voor Authenticated Users en verwijder Everyone
Grant-SmbShareAccess -Name "Projecten" -AccountName "Authenticated Users" -AccessRight Change -Force
Revoke-SmbShareAccess -Name "Projecten" -AccountName "Everyone" -Force
```

```powershell safe
# Controleer het resultaat op de share
Get-SmbShareAccess -Name "Projecten"
```
---
id: windows-server-wsus-ssl-https-configureren-beheer
title: WSUS met SSL/HTTPS configureren en beheren
category: windows-server
subcategory: Updatebeheer
description: Beschrijft stap voor stap hoe je WSUS beveiligt met een TLS-certificaat op poort 8531 en clients via GPO overschakelt naar HTTPS.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [WSUS, IIS, AD CS, GPO, PowerShell]
tags: [wsus, ssl, https, poort-8531, iis, certificaat, gpo, windows-update, wsusutil, beveiliging, tls, updatebeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [wsus-installeren-configureren, adcs-enterprise-ca-concept-installatie, gpo-beheer-powershell, windows-server-adcs-offline-root-ca-versus-subordinate-ca]
status: practice
errorcodes: []
source: Microsoft Learn - Secure WSUS with SSL | https://learn.microsoft.com/en-us/windows-server/administration/windows-server-update-services/deploy/2-configure-wsus | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard communiceert WSUS onversleuteld via HTTP op poort 8530. Omdat aanvallers op het interne netwerk onversleuteld updateverkeer kunnen manipuleren (Man-in-the-Middle), schakel je WSUS over naar HTTPS op poort 8531 met een intern certificaat uit AD CS. Dit voorkomt dat clients gemanipuleerde updatemetadata ontvangen.

## IIS-mappen en SSL-vereisten

Niet alle virtuele mappen onder `WSUS Administration` in IIS mogen op `Require SSL` staan. Updatebestanden zelf zijn al digitaal ondertekend door Microsoft en verlopen efficiënt zonder extra SSL-eis op de `Content`-map.

| Virtuele IIS-map | Require SSL inschakelen | Functie |
| :--- | :--- | :--- |
| `ApiRemoting30` | Ja | Beheerconsole en WSUS API-aanroepen |
| `ClientWebService` | Ja | Clientregistratie en updatemetadata |
| `DSSAuthWebService` | Ja | Authenticatie tussen downstream- en upstream-WSUS |
| `ServerSyncWebService` | Ja | Synchronisatie tussen WSUS-servers |
| `SimpleAuthWebService` | Ja | Client-targeting en eenvoudige authenticatie |
| `Content` / `Selfupdate` | Nee | Downloaden van ondertekende updatebestanden |

### Certificaat binden en WSUS op SSL zetten

Vraag eerst een Web Server-certificaat aan bij de interne Enterprise CA met de FQDN (zoals `srv-wsus01.contoso.local`) als Subject Alternative Name (SAN) en koppel dit in IIS aan de `https`-binding op poort `8531` van `WSUS Administration`.

```powershell change admin
# SSL-vereiste instellen op de vijf verplichte virtuele IIS-mappen
Import-Module WebAdministration
$vdirs = @(
  "ApiRemoting30", "ClientWebService", "DSSAuthWebService",
  "ServerSyncWebService", "SimpleAuthWebService"
)
foreach ($dir in $vdirs) {
  Set-WebConfigurationProperty -PSPath "IIS:\Sites\WSUS Administration\$dir" `
    -Filter "system.webServer/security/access" -Name "sslFlags" -Value "Ssl"
}
```

```cmd change admin
:: WSUS configureren voor SSL met de exacte FQDN uit het certificaat
"C:\Program Files\Update Services\Tools\wsusutil.exe" configuressl srv-wsus01.contoso.local
```

Pas daarna de WSUS-GPO aan onder `Computer Configuration` → `Policies` → `Administrative Templates` → `Windows Components` → `Windows Update` → `Specify intranet Microsoft update service location` naar `https://srv-wsus01.contoso.local:8531`.

> [!VERIFIEER] Controleer of op Windows Server 2022/2025 TLS 1.2 is ingeschakeld voor .NET Framework en IIS; oudere TLS 1.0/1.1-instellingen kunnen synchronisatie of de WSUS-beheerconsole verstoren.

## Voorbeeld

Op WSUS-server `SRV-WSUS01` (`10.20.10.25`) in domein `contoso.local` wordt `wsusutil configuressl` uitgevoerd nadat het AD CS-certificaat aan poort 8531 is gekoppeld.

```cmd change admin
"C:\Program Files\Update Services\Tools\wsusutil.exe" configuressl srv-wsus01.contoso.local
```

```text output
URL: https://srv-wsus01.contoso.local:8531
```

De WSUS-console herverbindt vervolgens automatisch via HTTPS op poort 8531 zonder certificaatwaarschuwing.

## Veelvoorkomende fouten

- **`Require SSL` aanzetten op de root van `WSUS Administration` of op `Content`**: Hierdoor mislukken updatedownloads op clients omdat `Content` en `Selfupdate` zonder verplichte SSL-vlag moeten werken.
- **Ontbrekende SAN of niet-vertrouwde CA op clients**: Als de FQDN niet in de Subject Alternative Name staat of het Root CA-certificaat niet via GPO is uitgerold naar `Trusted Root Certification Authorities`, weigeren clients verbinding (`0x8024402C` of `0x80072F8F`).
- **Windows Firewall blokkeert TCP 8531**: Vergeet niet de inkomende firewallregel `WSUS (HTTPS-In)` voor TCP-poort 8531 toe te staan op de WSUS-server.
- **Vergeten de GPO-URL bij te werken**: Clients blijven anders proberen te verbinden op `http://srv-wsus01.contoso.local:8530`, wat faalt zodra SSL verplicht is.

## Controle achteraf

Test op de WSUS-server de poort, de IIS-configuratie en start daarna een geforceerde scan op een testclient.

```powershell safe
# Controleer vanaf een domeinclient of TCP 8531 bereikbaar is
Test-NetConnection -ComputerName "srv-wsus01.contoso.local" -Port 8531

# Controleer op de WSUS-server of de WSUS-website en SSL-instelling actief zijn
(Get-WsusServer).UseSecureConnection
```

Voer op een client `gpupdate /force` en `UsoClient StartScan` uit en controleer in de WSUS-console of de client opnieuw rapporteert.
---
id: windows-server-adcs-offline-root-ca-versus-subordinate-ca
title: AD CS Two-Tier PKI Offline Root CA versus Subordinate Issuing CA
category: windows-server
subcategory: Certificaatservices
description: Vergelijkt de Offline Standalone Root CA en de Online Enterprise Subordinate CA in een two-tier AD CS PKI-architectuur.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [AD CS, PKI, Active Directory, PowerShell, Certutil]
tags: [adcs, pki, root-ca, subordinate-ca, issuing-ca, two-tier, crl, cdp, aia, certificaten, offline-ca, beveiliging]
wp: [B1-K1-W1, P2-K1-W1, P2-K1-W2]
related: [adcs-enterprise-ca-concept-installatie, windows-server-wsus-ssl-https-configureren-beheer, ad-ds-forest-installeren, gpo-beheer-powershell]
status: general
errorcodes: []
source: Microsoft Learn - Active Directory Certificate Services Overview | https://learn.microsoft.com/en-us/windows-server/networking/core-network-guide/cncg/server-certs/server-certificate-deployment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een productieomgeving plaats je een Root Certification Authority (Root CA) vrijwel nooit direct online in Active Directory. Met een Two-Tier PKI scheid je het vertrouwensanker (Offline Standalone Root CA) van de dagelijkse uitgifte van certificaten (Online Enterprise Subordinate CA). Als de Issuing CA wordt gecompromitteerd, kun je het certificaat ervan intrekken zonder de hele vertrouwensketen op alle apparaten te vervangen.

## Vergelijking Offline Root CA versus Subordinate CA

| Eigenschap | Offline Standalone Root CA | Online Enterprise Subordinate (Issuing) CA |
| :--- | :--- | :--- |
| Domeinlidmaatschap | Nee (werkgroepserver, geïsoleerd) | Ja (lid van Active Directory-domein) |
| Netwerkstatus | Uitgeschakeld, alleen aan voor onderhoud | Altijd online voor aanvragen en CRL-publicatie |
| Certificaatsjablonen | Niet ondersteund (handmatige uitgifte) | Volledig ondersteund inclusief Auto-Enrollment |
| Geldigheid CA-certificaat | Lang (bijv. 10 tot 20 jaar) | Korter dan Root CA (bijv. 5 jaar) |
| CRL-publicatie-interval | Lang (bijv. 6 tot 12 maanden, handmatig) | Kort (bijv. wekelijks + Delta CRL per dag) |
| Primaire taak | Alleen Subordinate CA-certificaten tekenen | Certificaten uitgeven aan gebruikers en servers |

### Voorbereiding met `CAPolicy.inf` op de Root CA

Voor je de AD CS-rol installeert op de Offline Root CA (`SRV-ROOTCA01`), plaats je `C:\Windows\CAPolicy.inf` zodat sleutellengte, hash-algoritme en vernieuwingsperiode direct goed staan.

```text safe
[Version]
Signature="$Windows NT$"

[PolicyStatementExtension]
Policies=InternalPolicy

[InternalPolicy]
OID=1.2.3.4.1455.67.89.5

[Certsrv_Server]
RenewalKeyLength=4096
RenewalValidityPeriod=Years
RenewalValidityPeriodUnits=20
CRLPeriod=Months
CRLPeriodUnits=6
CRLDeltaPeriod=Days
CRLDeltaPeriodUnits=0
LoadDefaultTemplates=0
```

### Root CA-certificaat en CRL in Active Directory publiceren

Nadat de Offline Root CA is ingericht, kopieer je het `.crt`- en `.crl`-bestand via verwisselbare media naar de Subordinate CA (`SRV-CA02.contoso.local`) en publiceer je ze in AD zodat alle domeincomputers de keten vertrouwen.

```cmd change admin
:: Root CA-certificaat en CRL publiceren in de Active Directory Configuration Partition
certutil -dspublish -f "C:\PKI\SRV-ROOTCA01_Contoso-Root-CA.crt" RootCA
certutil -dspublish -f "C:\PKI\Contoso-Root-CA.crl" SRV-ROOTCA01
```

> [!VERIFIEER] Gebruik voor CDP (CRL Distribution Point) en AIA (Authority Information Access) bij voorkeur een stabiele HTTP-URL zoals `http://pki.contoso.local/CertEnroll/` naast LDAP, zodat ook niet-domeinapparaten en Linux-servers certificaten kunnen valideren.

## Voorbeeld

Op de Online Enterprise Issuing CA `SRV-CA02.contoso.local` (`10.20.10.30`) controleer je de vertrouwensketen en CRL-bereikbaarheid van een uitgegeven webservercertificaat.

```cmd safe
certutil -urlfetch -verify "C:\PKI\srv-wsus01.cer"
```

```text output
Issuer:
    CN=Contoso Issuing CA 01
    DC=contoso
    DC=local
Subject:
    CN=srv-wsus01.contoso.local
Verified Issuance Policies: None
Verified Application Policies:
    1.3.6.1.5.5.7.3.1 Server Authentication
Leaf certificate revocation check passed
CertUtil: -verify command completed successfully.
```

## Veelvoorkomende fouten

- **De Offline Root CA lid maken van Active Directory**: Hierdoor gaat de isolatie verloren; een compromittering van Domain Admins geeft dan direct toegang tot de Root-privésleutel.
- **Vergeten de Root CRL periodiek te vernieuwen**: Verloopt de CRL van de Offline Root CA (bijv. na 6 maanden), dan mislukken certificaatcontroles in het hele domein terwijl de Issuing CA gezond lijkt.
- **Geen bereikbare HTTP CDP/AIA inrichten**: Als de CDP alleen naar `file://` of een uitgeschakelde Root CA verwijst, kunnen clients de intrekkingslijst niet ophalen.
- **Subordinate CA-geldigheid langer kiezen dan de resterende Root CA-geldigheid**: Een Issuing CA kan nooit certificaten uitgeven die langer geldig zijn dan het eigen CA-certificaat.

## Controle achteraf

Open `pkiview.msc` (Enterprise PKI) op `SRV-CA02` of controleer via PowerShell en `certutil` of zowel Root CA als Issuing CA status `OK` tonen voor AIA en CDP.

```powershell safe
# Controleren of het Root CA-certificaat aanwezig is in de NTAuth/Root-store van het domein
certutil -enterprise -viewstore Root | Select-String "Subject:"
Get-Service certsvc | Select-Object Name, Status, StartType
```
---
id: windows-server-rds-session-host-gebruikerslimieten-timeouts
title: RDS Session Host gebruikerslimieten en sessie-timeouts instellen
category: windows-server
subcategory: Remote Desktop Services
description: Legt uit hoe je inactieve en verbroken RDS-sessies automatisch beëindigt en gelijktijdige gebruikerssessies begrenst via GPO en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Remote Desktop Services, GPO, Windows Server, PowerShell]
tags: [rds, rdsh, remote-desktop, session-host, timeouts, disconnected-session, idle-limit, gpo, gebruikerslimieten, sessiebeheer, quser, logoff]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [gpo-beheer-powershell, ad-gebruikers-groepen-powershell, windows-server-fileserver-abe-access-based-enumeration, windows-server-smb-share-versus-ntfs-effectieve-rechten]
status: practice
errorcodes: []
source: Microsoft Learn - Remote Desktop Services Session Time Limits | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/welcome-to-rds | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers op een Remote Desktop Session Host (RDSH) sluiten hun RDS-venster vaak met het kruisje zonder af te melden. De sessie blijft dan in de status `Disconnected` staan en houdt RAM, CPU en User Profile Disk- of FSLogix-vergrendelingen vast. Met sessie-timeouts en gebruikerslimieten voorkom je overbelasting van de RDS-server en garandeer je een schone afmelding.

## Belangrijkste instellingen voor sessiebeheer

De instellingen kunnen worden geconfigureerd in een RDS Session Collection of via Group Policy onder `Computer Configuration` → `Policies` → `Administrative Templates` → `Windows Components` → `Remote Desktop Services` → `Remote Desktop Session Host`.

| Beleidsinstelling (GPO) | Padonderdeel | Praktische richtwaarde | Effect |
| :--- | :--- | :--- | :--- |
| `Set time limit for disconnected sessions` | `Session Time Limits` | `1 hour` of `2 hours` | Meldt verbroken sessies automatisch af en geeft RAM vrij |
| `Set time limit for active but idle RDS sessions` | `Session Time Limits` | `2 hours` of `4 hours` | Verbreekt langdurig inactieve sessies zonder invoer |
| `Set time limit for active RDS sessions` | `Session Time Limits` | `Never` (meestal uit) | Forceert verbreken zelfs terwijl gebruiker actief werkt |
| `Restrict RDS users to a single RDS session` | `Connections` | `Enabled` | Voorkomt meerdere gelijktijdige sessies per gebruiker |
| `Limit number of connections` | `Connections` | Afhankelijk van RAM/CPU | Begrenst totaal aantal gelijktijdige sessies op één host |

### Instellen via PowerShell op een RDS Session Collection

In een RDS-farm met een RD Connection Broker (`SRV-RDCB01`) stel je de timeouts per collectie in met de `RemoteDesktop`-module. Tijden worden in minuten opgegeven.

```powershell change admin
# Timeouts instellen op de RDS-collectie "KantoorApps"
Import-Module RemoteDesktop
Set-RDSessionCollectionConfiguration -CollectionName "KantoorApps" `
  -ConnectionBroker "srv-rdcb01.contoso.local" `
  -DisconnectedSessionLimitMin 120 `
  -IdleSessionLimitMin 180 `
  -ActiveSessionLimitMin 0 `
  -BrokenConnectionAction Disconnect `
  -AutomaticReconnectionEnabled $true
```

### Enkele sessie en limieten via GPO-registercontrole

Wanneer je geen Connection Broker gebruikt (losse RDSH-server) of strikte uniforme regels over meerdere collecties wilt afdwingen, configureer je de GPO op de OU met RDS Session Hosts.

```powershell safe
# Controleren of sessie-timeouts via GPO in het register van de RDSH-server zijn geland
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" |
  Select-Object MaxDisconnectionTime, MaxIdleTime, MaxConnectionTime, fSingleSessionPerUser
```

> [!VERIFIEER] Group Policy-instellingen voor `Session Time Limits` overschrijven altijd de instellingen van een RDS Session Collection. Kies één centrale bron (bij voorkeur GPO óf de Collection) om conflicten te voorkomen.

## Voorbeeld

Op RDS Session Host `SRV-RDS01` (`10.20.10.40`) in domein `contoso.local` bekijk je eerst de actieve en verbroken sessies met `quser` en daarna de ingestelde collectielimieten.

```cmd safe
quser /server:SRV-RDS01
```

```text output
 USERNAME              SESSIONNAME        ID  STATE   IDLE TIME  LOGON TIME
 j.devries             rdp-tcp#12          2  Active          .  02-12-2026 08:45
 m.bakker                                  4  Disc         1:35  02-12-2026 07:50
 s.visser              rdp-tcp#19          6  Active       0:12  02-12-2026 09:10
```

De sessie van `m.bakker` (ID `4`) staat al 1 uur en 35 minuten op `Disc` en wordt bij een limiet van `120` minuten over 25 minuten automatisch afgemeld.

## Veelvoorkomende fouten

- **Zowel GPO als RDS Collection configureren met verschillende waarden**: Beheerders passen de Collection aan in Server Manager, maar merken niets omdat een gekoppelde GPO voorrang heeft.
- **`ActiveSessionLimit` te kort instellen**: Hierdoor worden actief werkende medewerkers midden in hun werk verbroken, met mogelijk gegevensverlies in niet-opgeslagen documenten.
- **Geen timeout op `Disconnected` sessies instellen**: Verbroken sessies stapelen zich over dagen op, waardoor geheugen volloopt en geplande updates of FSLogix-profielen blijven hangen.
- **Vergeten dat `fSingleSessionPerUser` ook op beheerders kan doorwerken**: Als twee beheerders per ongeluk hetzelfde account delen, gooit de tweede sessie de eerste eruit; gebruik daarom altijd persoonlijke beheeraccounts.

## Controle achteraf

Verifieer na `gpupdate /force` op `SRV-RDS01` zowel de toegepaste GPO als de actuele collectie-instellingen en sessies.

```powershell safe
# Collectie-instellingen op de RD Connection Broker verifiëren
Get-RDSessionCollectionConfiguration -CollectionName "KantoorApps" `
  -ConnectionBroker "srv-rdcb01.contoso.local" -Collection |
  Select-Object CollectionName, DisconnectedSessionLimitMin, IdleSessionLimitMin, ActiveSessionLimitMin
```

```cmd safe
:: Controleren of de GPO op computerniveau correct is toegepast
gpresult /r /scope:computer
```
