---
id: windows-server-smb-encryptie-per-share-afdwingen
title: SMB-encryptie per share afdwingen op Windows Server
category: windows-server
subcategory: Bestandsbeheer en SMB
description: Beschrijft hoe je SMB 3.x-encryptie per gedeelde map en serverbreed inschakelt en controleert met PowerShell op Windows Server.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, SMB 3.1.1, PowerShell, Fileserver]
tags: [smb, smb-encryptie, smb3, encryptdata, fileserver, share, netwerkbeveiliging, powershell, windows-server, aes-256-gcm]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [fileserver-agdlp-smbshare, windows-server-fileserver-toegangsrechten-audit-4663, dfs-namespaces-en-replicatie, gpo-beheer-powershell]
status: official
errorcodes: []
source: Microsoft Learn SMB Security Enhancements | https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-security | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SMB-encryptie beveilig je bestandsverkeer tussen clients en een Windows-fileserver end-to-end tegen afluisteren en manipulatie op het interne netwerk. Je gebruikt dit bij gevoelige gedeelde mappen zoals financiële gegevens of HR-dossiers, zonder dat je daarvoor IPsec of aparte certificaten hoeft in te richten.

## Belangrijkste SMB-encryptieopties

| Instelling of parameter | Niveau | Werking | Aanbeveling |
| --- | --- | --- | --- |
| `Set-SmbShare -EncryptData $true` | Per share | Dwingt SMB 3.x-versleuteling af voor één gedeelde map | Gebruik voor gevoelige shares zoals `Financien` of `HR` |
| `Set-SmbServerConfiguration -EncryptData $true` | Serverbreed | Versleutelt standaard alle shares op de fileserver | Alleen als alle clients minimaal SMB 3.0 ondersteunen |
| `-RejectUnencryptedAccess $true` | Serverbreed | Weigert clients die geen SMB-encryptie ondersteunen | Inschakelen voor strikte beveiliging op moderne netwerken |
| `-RejectUnencryptedAccess $false` | Serverbreed | Laat oudere SMB 2.x-clients alsnog onversleuteld toe | Alleen tijdelijk tijdens migratie van legacy-apparaten |
| `EncryptionCiphers` | Serverbreed | Bepaalt het versleutelingsalgoritme zoals `AES-256-GCM` | Kies `AES-128-GCM` of `AES-256-GCM` op Windows Server 2022+ |

> [!VERIFIEER] Ondersteuning voor `AES-256-GCM` en het configureren van de ciphervolgorde via `Set-SmbServerConfiguration -EncryptionCiphers` vereist minimaal Windows Server 2022 en clients met Windows 11 of Windows Server 2022. Controleer vooraf of netwerkprinters, scanners of Linux-clients SMB 3.0+ ondersteunen voordat je `RejectUnencryptedAccess` op `$true` zet.

## Encryptie per share en serverbreed configureren

Schakel versleuteling in op een bestaande gedeelde map of direct bij het aanmaken van een nieuwe share:

```powershell change admin
# Bestaande share versleutelen
Set-SmbShare -Name "Financien" -EncryptData $true -Force

# Nieuwe share aanmaken met directe SMB-encryptie
New-SmbShare -Name "HR-Dossiers" -Path "D:\Data\HR-Dossiers" -FullAccess "CONTOSO\DL_HR_RW" -EncryptData $true

# Onversleutelde toegang op versleutelde shares strikt weigeren
Set-SmbServerConfiguration -RejectUnencryptedAccess $true -Force
```

Wil je op een Windows Server 2022- of 2025-fileserver specifiek moderne GCM-ciphers afdwingen, stel dan de gewenste voorkeur in:

```powershell change admin
Set-SmbServerConfiguration -EncryptionCiphers "AES_256_GCM,AES_128_GCM" -Force
```

## Voorbeeld

Op fileserver `SRV-FS01.contoso.local` (`10.20.10.5`) controleer je de encryptiestatus van de gedeelde mappen en bekijk je actieve clientverbindingen met `Get-SmbShare` en `Get-SmbSession`:

```text output
PS C:\> Get-SmbShare -Special $false | Select-Object Name, Path, EncryptData

Name        Path                EncryptData
----        ----                -----------
Financien   D:\Data\Financien          True
HR-Dossiers D:\Data\HR-Dossiers        True
Algemeen    D:\Data\Algemeen          False

PS C:\> Get-SmbSession | Select-Object ClientComputerName, ClientUserName, Dialect, NumOpens

ClientComputerName ClientUserName  Dialect NumOpens
------------------ --------------  ------- --------
10.20.20.41        CONTOSO\j.smit  3.1.1          3
10.20.20.52        CONTOSO\m.bos   3.1.1          1
```

## Veelvoorkomende fouten

- **Oudere apparaten verliezen toegang:** Multifunctionals, NAS-systemen of verouderde Linux-clients die alleen SMB 2.0 of 2.1 spreken krijgen `Access Denied` zodra `EncryptData` en `RejectUnencryptedAccess` aan staan.
- **Vergeten dat `RejectUnencryptedAccess` serverbreed werkt:** Staat deze optie op `$false`, dan kunnen legacy-clients stilletjes toch onversleuteld verbinding maken met een versleutelde share.
- **SMB-encryptie verwarren met NTFS-encryptie (EFS) of BitLocker:** SMB-encryptie beschermt uitsluitend het netwerkverkeer tijdens transport, niet de bestanden op schijf in rust.
- **CPU-belasting op drukke fileservers negeren:** Op oudere virtuele machines zonder AES-NI hardware-acceleratie kan serverbrede encryptie de doorvoersnelheid merkbaar verlagen.

## Controle achteraf

Controleer op de server de configuratie en test vanaf een client met `Get-SmbConnection` of de verbinding daadwerkelijk versleuteld (`Encrypted : True`) over SMB 3.1.1 loopt:

```powershell safe
# Op de fileserver
Get-SmbShare -Name "Financien" | Format-List Name, Path, EncryptData
Get-SmbServerConfiguration | Select-Object EncryptData, RejectUnencryptedAccess, EnableSMB2Protocol

# Op een Windows-client na het openen van \\SRV-FS01.contoso.local\Financien
Get-SmbConnection | Select-Object ServerName, ShareName, Dialect, Encrypted
```
---
id: windows-server-fileserver-toegangsrechten-audit-4663
title: Bestandstoegang auditen met Event ID 4663 op een fileserver
category: windows-server
subcategory: Auditing en Beveiliging
description: Legt uit hoe je Advanced Audit Policy en NTFS SACL-regels configureert om bestandstoegang op een Windows-fileserver vast te leggen met Event ID 4663.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, NTFS, Event Viewer, Auditpol, PowerShell]
tags: [event-4663, auditing, sacl, fileserver, ntfs, toegangsrechten, security-log, auditpol, logging, beveiliging]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [fileserver-agdlp-smbshare, windows-server-smb-encryptie-per-share-afdwingen, gpo-beheer-powershell, ad-gebruikers-groepen-powershell]
status: official
errorcodes: []
source: Microsoft Learn Event 4663 An attempt was made to access an object | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4663 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met bestandstoegangsauditing registreert Windows Server precies welke gebruiker op welk tijdstip een bestand of map op een fileserver heeft geopend, gewijzigd of verwijderd. Dit gebruik je voor beveiligingsincidenten, compliance-eisen en het achterhalen van verdwenen bestanden via Event ID `4663` in het Security-logboek.

## Benodigde onderdelen voor Event ID 4663

| Onderdeel | Locatie | Functie | Belangrijke aandachtspunten |
| --- | --- | --- | --- |
| Advanced Audit Policy | GPO of `auditpol` | Schakelt subcategorie `File System` in | Zet zowel `Success` als `Failure` aan |
| NTFS SACL (Audit-regel) | Mapeigenschappen of `Set-Acl` | Bepaalt op welke map en acties wordt gelogd | Kies gericht voor `Delete`, `WriteData` of `ChangePermissions` |
| Event ID `4663` | Security Event Log | Registreert de daadwerkelijke toegangspoging | Bevat gebruiker, bestandspad en `Access Mask` |
| Event ID `4660` | Security Event Log | Registreert dat een object is verwijderd | Bevat geen bestandsnaam; koppel via `Handle ID` aan `4663` |
| Logboekgrootte | Event Viewer / GPO | Voorkomt dat recente gebeurtenissen te snel overschreven worden | Vergroot Security-log naar minimaal 256 MB tot 1 GB |

> [!VERIFIEER] Wanneer je Advanced Audit Policy via Group Policy uitrolt, moet de beleidsinstelling `Audit: Force audit policy subcategory settings (Windows Vista or later) to override audit policy category settings` zijn ingeschakeld. Anders kunnen verouderde basis-auditinstellingen de subcategorie `File System` overschrijven.

## Auditbeleid en SACL configureren

Schakel eerst lokaal (of via GPO onder `Computer Configuration > Policies > Windows Settings > Security Settings > Advanced Audit Policy Configuration > Object Access > Audit File System`) de juiste subcategorie in en voeg daarna een gerichte SACL toe op de gedeelde map:

```powershell change admin
# 1. Subcategorie File System inschakelen voor geslaagde en mislukte toegang
auditpol /set /subcategory:"File System" /success:enable /failure:enable

# 2. NTFS-auditregel (SACL) toevoegen op D:\Data\HR voor verwijderen en wijzigen
$pad = "D:\Data\HR"
$acl = Get-Acl -Path $pad -Audit
$rechten = [System.Security.AccessControl.FileSystemRights]"Delete,DeleteSubdirectoriesAndFiles,WriteData,ChangePermissions"
$overerving = [System.Security.AccessControl.InheritanceFlags]"ContainerInherit,ObjectInherit"
$propagatie = [System.Security.AccessControl.PropagationFlags]"None"
$auditType = [System.Security.AccessControl.AuditFlags]"Success,Failure"

$regel = New-Object System.Security.AccessControl.FileSystemAuditRule("CONTOSO\Domain Users", $rechten, $overerving, $propagatie, $auditType)
$acl.AddAuditRule($regel)
Set-Acl -Path $pad -AclObject $acl
```

Filter vervolgens gericht op Event ID `4663` om direct te zien wie een bestand heeft gewijzigd of verwijderd:

```powershell safe
Get-WinEvent -FilterHashtable @{LogName = 'Security'; Id = 4663} -MaxEvents 10 |
    ForEach-Object {
        $xml = [xml]$_.ToXml()
        [PSCustomObject]@{
            Tijdstip  = $_.TimeCreated
            Gebruiker = ($xml.Event.EventData.Data | Where-Object Name -eq 'SubjectUserName').'#text'
            Bestand   = ($xml.Event.EventData.Data | Where-Object Name -eq 'ObjectName').'#text'
            Actie     = ($xml.Event.EventData.Data | Where-Object Name -eq 'AccessList').'#text'.Trim()
        }
    } | Format-Table -AutoSize
```

## Voorbeeld

Op fileserver `SRV-FS01.contoso.local` (`10.20.10.5`) toont het PowerShell-filter direct welke gebruiker een HR-document uit `D:\Data\HR` heeft verwijderd:

```text output
Tijdstip             Gebruiker Bestand                                    Actie
--------             --------- -------                                    -----
02-12-2026 10:14:22  j.bakker  D:\Data\HR\Salarisoverzicht_2026.xlsx      %%1537
02-12-2026 10:13:58  m.devries D:\Data\HR\Contract_Klaassen.docx          %%4417
02-12-2026 09:45:11  j.bakker  D:\Data\HR\Verlofplanning.xlsx             %%4417
```

In deze uitvoer staat `%%1537` voor `DELETE` (bestand verwijderd) en `%%4417` voor `WriteData` (bestand gewijzigd of overschreven).

## Veelvoorkomende fouten

- **Wel Audit Policy aanzetten, maar geen SACL op de map instellen:** Zonder auditregels op de NTFS-map genereert Windows geen enkele Event ID `4663`.
- **Te brede auditregels instellen (`FullControl` of `ReadData` op de hele schijf):** Dit veroorzaakt duizenden events per minuut waardoor het Security-log binnen minuten volloopt en nuttige meldingen verloren gaan.
- **Security-log op standaardgrootte van 20 MB laten staan:** Op een actieve fileserver worden oudere meldingen te snel overschreven voordat een incident wordt opgemerkt.
- **Alleen naar Event ID `4660` kijken:** Event `4660` meldt dat iets is verwijderd, maar vermeldt geen bestandsnaam; je hebt altijd de bijbehorende `4663` met hetzelfde `Handle ID` nodig.

## Controle achteraf

Verifieer of de subcategorie actief is, of de SACL op de doelmap staat en of een testverwijdering direct een nieuwe Event ID `4663` oplevert:

```powershell safe
auditpol /get /subcategory:"File System"
(Get-Acl -Path "D:\Data\HR" -Audit).Audit | Format-Table IdentityReference, FileSystemRights, AuditFlags -AutoSize
Get-WinEvent -FilterHashtable @{LogName = 'Security'; Id = 4663} -MaxEvents 3 | Select-Object TimeCreated, Id, Message
```
---
id: windows-server-wsus-opschonen-server-cleanup-wizard
title: WSUS opschonen met de Server Cleanup Wizard en PowerShell
category: windows-server
subcategory: Updatebeheer en WSUS
description: Behandelt het periodiek opschonen van verouderde updates, computerobjecten en schijfruimte in WSUS met de Server Cleanup Wizard en Invoke-WsusServerCleanup.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WSUS, PowerShell, IIS]
tags: [wsus, server-cleanup-wizard, invoke-wsusservercleanup, updatebeheer, opschonen, schijfruimte, susdb, windows-update, onderhoud, powershell]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W1]
related: [wsus-installeren-configureren, windows-server-iis-logbestanden-rotatie-analyse, windows-server-backup-wbadmin, gpo-beheer-powershell]
status: official
errorcodes: []
source: Microsoft Learn Invoke-WsusServerCleanup | https://learn.microsoft.com/en-us/powershell/module/updateservices/invoke-wsusservercleanup | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een WSUS-server verzamelt elke maand gigabytes aan nieuwe Windows-updates en metagegevens in de `SUSDB`-database. Zonder periodiek onderhoud raakt de opslagschijf vol, wordt de WSUS-console traag en lopen clients tegen synchronisatiefouten aan. Met de Server Cleanup Wizard of `Invoke-WsusServerCleanup` houd je WSUS snel en betrouwbaar.

## Opschoonopties van WSUS

| Optie in Server Cleanup Wizard | PowerShell-parameter | Wat wordt opgeruimd | Aanbevolen volgorde |
| --- | --- | --- | --- |
| Expired updates | `-DeclineExpiredUpdates` | Weigert door Microsoft ingetrokken updates | 1 |
| Superseded updates | `-DeclineSupersededUpdates` | Weigert updates die vervangen zijn door nieuwere versies | 2 |
| Unused updates and update revisions | `-CleanupObsoleteUpdates` | Verwijdert oude update-revisies uit de `SUSDB` | 3 |
| Computers not contacting the server | `-CleanupObsoleteComputers` | Verwijdert clients die langer dan 30 dagen geen rapport stuurden | 4 |
| Update revisions compression | `-CompressUpdates` | Verwijdert overbodige metadata van oudere updaterevisies | 5 |
| Unneeded update files | `-CleanupUnneededContentFiles` | Verwijdert losse `.cab`- en `.exe`-bestanden uit `WsusContent` | 6 |

> [!VERIFIEER] Microsoft heeft WSUS als verouderde rol (deprecated) gemarkeerd voor toekomstige functies, hoewel het op Windows Server 2022 en 2025 volledig ondersteund blijft. Bij een lang niet opgeschoonde `SUSDB` kan het combineren van alle parameters in één opdracht een SQL-timeout veroorzaken; voer de stappen dan afzonderlijk uit.

## WSUS opschonen via PowerShell

Maak eerst een back-up of snapshot en controleer de vrije schijfruimte. Voer daarna de opschoonstappen één voor één uit zodat `SUSDB` en IIS `WsusPool` niet vastlopen:

```powershell change admin
# Verbinding maken met de lokale WSUS-instantie
$wsus = Get-WsusServer

# Stapsgewijs opschonen om database-timeouts te voorkomen
Invoke-WsusServerCleanup -UpdateServer $wsus -DeclineExpiredUpdates
Invoke-WsusServerCleanup -UpdateServer $wsus -DeclineSupersededUpdates
Invoke-WsusServerCleanup -UpdateServer $wsus -CleanupObsoleteUpdates
Invoke-WsusServerCleanup -UpdateServer $wsus -CleanupObsoleteComputers
Invoke-WsusServerCleanup -UpdateServer $wsus -CompressUpdates
Invoke-WsusServerCleanup -UpdateServer $wsus -CleanupUnneededContentFiles
```

Als de WSUS-console eerder crashte met een `Connection Error` tijdens opschonen, verhoog dan eerst de geheugenlimiet van de IIS Application Pool `WsusPool` naar bijvoorbeeld 4 GB (`4194304` KB):

```powershell change admin
Import-Module WebAdministration
Set-ItemProperty -Path "IIS:\AppPools\WsusPool" -Name "recycling.periodicRestart.privateMemory" -Value 4194304
Restart-WebAppPool -Name "WsusPool"
```

## Voorbeeld

Op updateserver `SRV-WSUS01.contoso.local` (`10.20.10.12`) toont de uitvoering van `Invoke-WsusServerCleanup` hoeveel verouderde items en opslagruimte zijn vrijgemaakt:

```text output
PS C:\> Invoke-WsusServerCleanup -UpdateServer $wsus -DeclineSupersededUpdates
Superseded Updates Declined: 418

PS C:\> Invoke-WsusServerCleanup -UpdateServer $wsus -CleanupObsoleteUpdates
Obsolete Updates Deleted: 127

PS C:\> Invoke-WsusServerCleanup -UpdateServer $wsus -CleanupUnneededContentFiles
Diskspace Freed: 28451926016
```

In dit voorbeeld is bijna 26,5 GB aan overbodige bestanden uit `D:\WSUS\WsusContent` verwijderd.

## Veelvoorkomende fouten

- **Alle 6 opschoonopties tegelijk starten na maanden achterstand:** De Windows Internal Database (`WID`) loopt vaak tegen een query-timeout aan, waardoor de wizard afbreekt zonder resultaat.
- **`WsusPool` op standaard geheugenlimiet laten staan:** De standaardlimiet van ~1,8 GB in IIS is voor middelgrote omgevingen te krap, wat leidt tot `Reset Server Node`-meldingen in de WSUS-console.
- **Handmatig bestanden verwijderen uit `WsusContent`:** Verwijder nooit direct bestanden via Verkenner; WSUS verliest dan de synchronisatie met `SUSDB` en downloadt ontbrekende bestanden opnieuw of geeft foutmeldingen.
- **Geen maandelijkse taak inplannen:** Na een grote eerste opschoning loopt de database binnen enkele Patch Tuesdays weer vol als er geen geplande taak (Task Scheduler) draait.

## Controle achteraf

Controleer na afloop de vrije schijfruimte, de status van `WsusPool` en of de WSUS-service foutloos bereikbaar blijft:

```powershell safe
Get-Volume -DriveLetter D | Select-Object DriveLetter, SizeRemaining, Size
Get-Service -Name WsusService, W3SVC | Select-Object Name, Status
(Get-WsusServer).GetStatus() | Select-Object UpdateCount, NeededByComputersCount, FailedOrNeededCount
```
---
id: windows-server-iis-logbestanden-rotatie-analyse
title: IIS-logbestanden configureren, roteren en analyseren
category: windows-server
subcategory: Webserver en IIS
description: Laat zien hoe je W3C-logging in IIS beheert, oude logbestanden automatisch roteert of opruimt en HTTP-fouten analyseert met PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, IIS, PowerShell, W3C Logging]
tags: [iis, logbestanden, w3svc, logrotatie, http-statuscodes, webserver, powershell, schijfruimte, troubleshooting, analyse]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [windows-server-wsus-opschonen-server-cleanup-wizard, windows-server-fileserver-toegangsrechten-audit-4663, dns-server-zones-records, adcs-enterprise-ca-concept-installatie]
status: official
errorcodes: []
source: Microsoft Learn Manage IIS Log File Storage | https://learn.microsoft.com/en-us/iis/manage/provisioning-and-managing-iis/managing-iis-log-file-storage | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Internet Information Services (IIS) schrijft standaard elke HTTP-aanvraag weg in tekstbestanden onder `C:\inetpub\logs\LogFiles`, maar verwijdert oude bestanden nooit automatisch. Zonder logbeheer kan de systeemschijf vollopen en stoppen webapplicaties. Daarnaast zijn deze W3C-logbestanden essentieel om 4xx- en 5xx-fouten of trage verzoeken snel te onderzoeken.

## Belangrijke IIS-loginstellingen en W3C-velden

| Instelling of W3C-veld | Standaardwaarde of voorbeeld | Betekenis | Praktisch gebruik |
| --- | --- | --- | --- |
| Logpad (`directory`) | `C:\inetpub\logs\LogFiles` | Hoofdmap met submap `W3SVC1`, `W3SVC2`, enz. | Verplaats bij voorkeur naar een aparte dataschijf zoals `D:\Logs\IIS` |
| Rotatie (`period`) | `Daily` | Maakt dagelijks een nieuw bestand `u_exJJMMDD.log` | Voorkomt onhandelbaar grote enkele logbestanden |
| `cs-method` en `cs-uri-stem` | `GET /api/orders` | HTTP-methode en opgevraagde URL | Achterhalen welke pagina of API fouten veroorzaakt |
| `c-ip` | `10.20.10.45` | IP-adres van de client of reverse proxy | Opsporen van foutieve clients of overbelasting |
| `sc-status` en `sc-substatus` | `500` en `19` | HTTP-statuscode en IIS-substatus | Onderscheiden van configuratiefouten (`500.19`) en rechten (`401.3`) |
| `time-taken` | `1420` | Verwerkingstijd in milliseconden | Signaleren van trage databasequeries of back-ends |

> [!VERIFIEER] IIS gebruikt standaard UTC-tijdstempels voor zowel de bestandsnamen als de tijdstippen in W3C-logbestanden. Schakel `localTimeRollover` alleen in als dit aansluit bij je SIEM of logverzameling, en houd er rekening mee dat de tijden binnen het bestand nog steeds UTC blijven.

## Logpad instellen, oude logs opschonen en fouten analyseren

Verplaats het logpad naar een dataschijf en stel dagelijkse rotatie in met de `WebAdministration`-module:

```powershell change admin
Import-Module WebAdministration

# Logpad voor Default Web Site verplaatsen naar D:\Logs\IIS met dagelijkse rotatie
Set-ItemProperty -Path "IIS:\Sites\Default Web Site" -Name "logFile.directory" -Value "D:\Logs\IIS"
Set-ItemProperty -Path "IIS:\Sites\Default Web Site" -Name "logFile.period" -Value "Daily"
```

Ruim vervolgens periodiek via een geplande taak (Task Scheduler) logbestanden op die ouder zijn dan 30 dagen:

```powershell change admin
$logPad = "D:\Logs\IIS"
$grens = (Get-Date).AddDays(-30)

Get-ChildItem -Path $logPad -Filter "*.log" -Recurse |
    Where-Object { $_.LastWriteTime -lt $grens } |
    Remove-Item -Force
```

Analyseer het meest recente IIS-logbestand met PowerShell om HTTP 4xx- en 5xx-fouten direct te groeperen:

```powershell safe
$logBestand = Get-ChildItem -Path "D:\Logs\IIS\W3SVC1\*.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$velden = (Select-String -Path $logBestand.FullName -Pattern "^#Fields:" | Select-Object -First 1).Line -replace "^#Fields:\s*", "" -split "\s+"

Get-Content -Path $logBestand.FullName |
    Where-Object { $_ -notmatch "^#" } |
    ConvertFrom-Csv -Delimiter " " -Header $velden |
    Where-Object { [int]$_.'sc-status' -ge 400 } |
    Group-Object 'sc-status', 'cs-uri-stem' |
    Sort-Object Count -Descending |
    Select-Object Count, Name
```

## Voorbeeld

Op webserver `SRV-WEB01.contoso.local` (`10.20.10.20`) laat de PowerShell-analyse direct zien welke foutcodes vandaag het vaakst voorkomen:

```text output
Count Name
----- ----
   42 500, /api/facturen
   19 404, /assets/logo-oud.png
    7 401, /beheer/login
    2 503, /api/rapportage
```

Met deze samenvatting zie je direct dat `/api/facturen` 42 keer een `500 Internal Server Error` teruggeeft, zodat je gericht de applicatielogs kunt onderzoeken.

## Veelvoorkomende fouten

- **Ervan uitgaan dat IIS oude logbestanden zelf opruimt:** IIS roteert bestanden wel per dag of grootte, maar verwijdert ze nooit uit zichzelf; zonder retentiescript loopt `C:\` vol.
- **UTC-tijdstippen verwarren met Nederlandse tijd:** Tijdens wintertijd loopt het W3C-log 1 uur achter en tijdens zomertijd 2 uur achter op lokale tijd, waardoor je op het verkeerde tijdslot zoekt.
- **Geen NTFS-schrijfrechten op de nieuwe logmap:** Na het verplaatsen naar `D:\Logs\IIS` moet het systeemaccount `SYSTEM` volledige rechten hebben, anders stopt IIS stilzwijgend met loggen.
- **Kijken in de verkeerde `W3SVC`-map:** Elke website in IIS heeft een eigen Site ID (`W3SVC1`, `W3SVC2`, enz.); controleer eerst het ID met `Get-Website`.

## Controle achteraf

Controleer het ingestelde logpad, de Site ID en of er een actueel daglog wordt aangemaakt met voldoende vrije schijfruimte:

```powershell safe
Import-Module WebAdministration
Get-Website | Select-Object Name, ID, State, @{N = 'LogDir'; E = { $_.logFile.directory } }
Get-ChildItem -Path "D:\Logs\IIS\W3SVC1" -Filter "*.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 3 Name, Length, LastWriteTime
Get-Volume -DriveLetter D | Select-Object DriveLetter, SizeRemaining
```
---
id: windows-server-rds-sessie-schaduwen-beheer
title: RDS-gebruikerssessies beheren en schaduwen op Windows Server
category: windows-server
subcategory: Remote Desktop Services
description: Legt uit hoe een beheerder actieve RDS-sessies opvraagt, via GPO de juiste shadow-rechten instelt en veilig meekijkt of besturing overneemt met mstsc.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Remote Desktop Services, GPO, PowerShell]
tags: [rds, shadow, sessie-schaduwen, mstsc, qwinsta, remote-desktop, meekijken, gpo, gebruikerssessies, beheer]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W3]
related: [gpo-beheer-powershell, ad-gebruikers-groepen-powershell, windows-server-fileserver-toegangsrechten-audit-4663, windows-server-smb-encryptie-per-share-afdwingen]
status: official
errorcodes: []
source: Microsoft Learn Remote Desktop Services Shadowing | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/clients/remote-desktop-app-compare | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Remote Desktop Session Host (RDSH) werken meerdere gebruikers gelijktijdig op één server. Wanneer een gebruiker een foutmelding krijgt of een sessie vastloopt, kan een beheerder via RDS-sessieschaduwen (shadowing) direct meekijken of de besturing overnemen zonder extra third-party software te installeren.

## Shadow-beleidsopties en mstsc-parameters

De GPO-instelling bevindt zich onder `Computer Configuration > Policies > Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Connections > Set rules for remote control of Remote Desktop Services user sessions`.

| GPO-waarde | Modus | Gebruikerstoestemming vereist | Bijbehorende `mstsc`-opties |
| --- | --- | --- | --- |
| `0` | Geen remote control toegestaan | Niet van toepassing | Shadowing geblokkeerd |
| `1` | Volledige besturing met toestemming | Ja (aanbevolen voor AVG/privacy) | `/shadow:ID /control` |
| `2` | Volledige besturing zonder toestemming | Nee | `/shadow:ID /control /noConsentPrompt` |
| `3` | Alleen meekijken met toestemming | Ja | `/shadow:ID` |
| `4` | Alleen meekijken zonder toestemming | Nee | `/shadow:ID /noConsentPrompt` |

> [!VERIFIEER] Voor RDS-shadowing vanaf een beheerwerkstation moeten op de Session Host de Windows Firewall-regels voor `File and Printer Sharing (SMB-In)` (TCP 445) en `Remote Desktop - Shadow (TCP-In)` ingeschakeld zijn. Stem bovendien af met het privacybeleid van de organisatie of meekijken zonder toestemming (`2` of `4`) is toegestaan.

## Sessie-ID opvragen, schaduwen en sessies beheren

Vraag eerst de actieve gebruikerssessies en hun numerieke `Session ID` op via PowerShell of `quser`:

```powershell safe
# Alle sessies op een specifieke RDS Session Host opvragen
quser /server:SRV-RDS01.contoso.local

# Alternatief in een volledige RDS-omgeving via de Connection Broker
Import-Module RemoteDesktop
Get-RDUserSession -ConnectionBroker "SRV-RDCB01.contoso.local" |
    Select-Object HostServer, UserName, UnifiedSessionId, SessionState
```

Start daarna de shadow-sessie met `mstsc.exe` en het juiste sessie-ID. Voor een vastgelopen sessie zonder interactie kun je de gebruiker netjes afmelden:

```powershell change admin
# Meekijken met besturing (gebruiker krijgt toestemmingsmelding)
mstsc.exe /v:SRV-RDS01.contoso.local /shadow:14 /control

# Alleen meekijken zonder muis- of toetsenbordbesturing
mstsc.exe /v:SRV-RDS01.contoso.local /shadow:14

# Vastgelopen RDS-sessie afmelden via Connection Broker
Invoke-RDUserLogoff -HostServer "SRV-RDS01.contoso.local" -UnifiedSessionID 14 -Force
```

Zorg op de Session Host dat de benodigde firewallregel voor shadowing actief is:

```powershell change admin
Enable-NetFirewallRule -DisplayGroup "Remote Desktop"
```

## Voorbeeld

Op beheerstation `ADM-01.contoso.local` bekijk je de actieve sessies op `SRV-RDS01.contoso.local` (`10.20.10.30`) voordat je sessie `14` schaduwt:

```text output
PS C:\> quser /server:SRV-RDS01.contoso.local
 USERNAME              SESSIONNAME        ID  STATE   IDLE TIME  LOGON TIME
 j.smit                rdp-tcp#4          12  Active          .  02-12-2026 08:29
 l.vermeer             rdp-tcp#7          14  Active          .  02-12-2026 09:04
 p.hendriks                               19  Disc         1:12  02-12-2026 08:15
```

Gebruiker `l.vermeer` heeft sessie-ID `14` en status `Active`, dus `mstsc.exe /v:SRV-RDS01.contoso.local /shadow:14 /control` toont haar direct een verzoek om goedkeuring.

## Veelvoorkomende fouten

- **Proberen een `Disconnected` (`Disc`) sessie te schaduwen:** RDS kan alleen sessies met de status `Active` schaduwen; bij een verbroken sessie krijg je een foutmelding.
- **Firewall blokkeert SMB of dynamische RPC-poorten:** Als `Remote Desktop - Shadow (TCP-In)` of TCP 445 op de Session Host dicht staat, verschijnt foutmelding `Shadow Error: Access is denied` of `RPC server is unavailable`.
- **Onvoldoende beheerrechten op de Session Host:** De helpdeskmedewerker moet lokaal lid zijn van `Administrators` of expliciete RDS Shadow-rechten hebben ontvangen via WMI-machtigingen op `Win32_TSPermissionsSetting`.
- **`/noConsentPrompt` gebruiken terwijl de GPO waarde `1` of `3` afdwingt:** De verbinding wordt direct geweigerd omdat het beleid toestemming van de gebruiker verplicht stelt.

## Controle achteraf

Verifieer op de Session Host of het GPO-beleid en de firewallregels actief zijn en controleer na een afmelding dat de sessie verdwenen is:

```powershell safe
gpresult /r /scope:computer
Get-NetFirewallRule -DisplayName "*Remote Desktop - Shadow*" | Select-Object DisplayName, Enabled, Profile
quser /server:SRV-RDS01.contoso.local
```
