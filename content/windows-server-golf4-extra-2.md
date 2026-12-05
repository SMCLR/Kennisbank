---
id: windows-server-certificate-autoenrollment-troubleshooting
title: Certificaat auto-enrollment troubleshooten in Active Directory
category: windows-server
subcategory: PKI & Certificaten
description: Systematisch opsporen en oplossen van fouten bij automatische certificaataanvraag via AD CS en Group Policy.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [AD CS, GPO, PKI, PowerShell]
tags: [adcs, auto-enrollment, certificaten, certutil, pki, gpo, troubleshooting, certificate template, eventlog, windows server]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W2]
related: [adcs-enterprise-ca-concept-installatie, gpo-beheer-powershell, ad-replicatie-repadmin-dcdiag, windows-server-gpo-backup-import-migratietabel]
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot certificate autoenrollment | https://learn.microsoft.com/en-us/troubleshoot/windows-server/certificates-and-public-key-infrastructure-pki/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer domeincomputers of gebruikers geen certificaten automatisch ontvangen of vernieuwen vanuit een Enterprise Certification Authority (AD CS), bijvoorbeeld voor LDAPS, WinRM over HTTPS, 802.1X of interne webservers.

## Diagnose-overzicht

Auto-enrollment faalt meestal op een van de vier lagen hieronder. Werk ze van boven naar beneden af.

| Laag | Controlepunt | Veelvoorkomend symptoom |
| :--- | :--- | :--- |
| Group Policy | Auto-Enrollment ingeschakeld onder Public Key Policies | Client doet helemaal geen aanvraagpoging |
| Template en ACL | Rechten `Read`, `Enroll` en `Autoenroll` op template | Event ID 13 of 64 met `Access is denied` |
| CA-publicatie | Template toegevoegd aan `Certificate Templates` op CA | Template ontbreekt in `certutil -template` |
| Netwerk en AD | RPC/DCOM naar CA en replicatie Configuration-partitie | `RPC server is unavailable` bij `certutil -ping` |

> [!VERIFIEER] Exacte Event ID's kunnen licht verschillen per Windows-versie; controleer altijd zowel het logboek `Application` (bron `AutoEnrollment`) als `Microsoft-Windows-CertificateServicesClient-AutoEnrollment/Operational`.

## Stappenplan en diagnosecommando's

Controleer eerst op de getroffen server of client of het GPO-beleid actief is, of de CA bereikbaar is en welke templates beschikbaar zijn voor het computeraccount:

```powershell safe
# 1. Controleer toegepaste GPO's op het computersysteem
gpresult /scope computer /v | Select-String -Pattern "AutoEnrollment|Public Key"

# 2. Test bereikbaarheid van de Enterprise CA
certutil -ping

# 3. Controleer beschikbare templates en rechten voor dit systeem
certutil -template | Select-String -Pattern "TemplatePropCommonName|Autoenroll"

# 4. Bekijk recente auto-enrollment fouten in het gebeurtenislogboek
Get-WinEvent -LogName Application -MaxEvents 20 |
    Where-Object { $_.ProviderName -like "*AutoEnrollment*" } |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

Forceer na het herstellen van GPO-instellingen, template-rechten of firewallregels een beleidsupdate en een directe auto-enrollment cyclus als beheerder:

```powershell change admin
# Vernieuw groepsbeleid voor het computeraccount
gpupdate /target:computer /force

# Trigger handmatig computer auto-enrollment
certutil -pulse

# Controleer desgewenst de CA-configuratie vanuit Active Directory
certutil -config - -ping
```

## Voorbeeld

Hieronder zie je de diagnose-uitvoer op lidserver `SRV-01.contoso.local` (`10.20.10.5`) die communiceert met Enterprise CA `CA-01.contoso.local` (`10.20.10.12`):

```text output
PS C:\> certutil -ping
Connecting to CA-01.contoso.local\Contoso-Enterprise-CA ...
Server "Contoso-Enterprise-CA" ICertRequest2 interface is alive (16ms)
CertUtil: -ping command completed successfully.

PS C:\> certutil -pulse
CertUtil: -pulse command completed successfully.

PS C:\> Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, NotAfter, Thumbprint

Subject                       NotAfter             Thumbprint
-------                       --------             ----------
CN=SRV-01.contoso.local       02-12-2027 10:14:22  9F4A2C18E7B10D443A88C5E210F9B6C3D2A14E77
```

## Veelvoorkomende fouten

- **Alleen Enroll-recht toegekend**: zonder het vinkje `Autoenroll` op het tabblad Security van de template vraagt de client het certificaat nooit automatisch aan.
- **Template niet uitgegeven op de CA**: de template bestaat wel in AD, maar is niet toegevoegd via de Certification Authority MMC onder `Certificate Templates` -> `New` -> `Certificate Template to Issue`.
- **RPC-poorten geblokkeerd door firewall**: TCP-poort 135 en het dynamische RPC-poortbereik (standaard 49152-65535) moeten openstaan tussen client en Enterprise CA.
- **Vertraagde AD-replicatie of verouderde Kerberos-ticket**: een nieuw lidmaatschap van een beveiligingsgroep werkt voor een computeraccount pas na een herstart of vernieuwing van het computer-Kerberos-ticket (`klist -li 0x3e7 purge`).

## Controle achteraf

Verifieer dat het certificaat aanwezig is in de juiste store, een geldige privésleutel bezit en vertrouwd wordt door de keten:

```powershell safe
Get-ChildItem Cert:\LocalMachine\My |
    Select-Object Subject, Issuer, HasPrivateKey, NotBefore, NotAfter
certutil -verify -urlfetch
```
---
id: windows-server-performance-baseline-vastleggen
title: Performance baseline vastleggen op Windows Server
category: windows-server
subcategory: Monitoring & Performance
description: Een meetbare prestatiebaseline opbouwen en analyseren met Performance Monitor, logman en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [PerfMon, Logman, PowerShell, Windows Server]
tags: [performance, baseline, perfmon, logman, data collector set, cpu, geheugen, disk iops, monitoring, windows server]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1]
related: [windows-server-boot-volume-raid1-herstelplan, windows-server-backup-wbadmin, fileserver-agdlp-smbshare, wsus-installeren-configureren]
status: practice
errorcodes: []
source: Microsoft Learn - Performance Monitor and Logman | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/logman | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure voordat je een nieuwe server in productie neemt of een grote wijziging doorvoert. Met een vastgelegde baseline kun je bij latere traagheidsklachten objectief vergelijken wat normaal gedrag is voor CPU, geheugen, schijf en netwerk.

## Essentiele prestatiemeters en drempelwaarden

Leg minimaal de vier kernresources vast tijdens een representatieve werkweek (inclusief piekuren en back-upvensters).

| Resource | Prestatiemeter (PerfMon counter) | Richtwaarde bij gezonde belasting |
| :--- | :--- | :--- |
| CPU | `\Processor(_Total)\% Processor Time` | Structureel onder 75% (korte pieken toegestaan) |
| CPU-wachtrij | `\System\Processor Queue Length` | Onder 2 per logische processor |
| Geheugen | `\Memory\Available MBytes` en `Pages/sec` | Minimaal 10% vrij; lage paging naar schijf |
| Schijflatentie | `\PhysicalDisk(*)\Avg. Disk sec/Read` en `Write` | Onder 0,015 s (15 ms) voor SSD/SAN |
| Netwerk | `\Network Interface(*)\Bytes Total/sec` | Structureel onder 70% van linksnelheid |

> [!VERIFIEER] Op Nederlandstalige Windows Server-installaties kunnen counter-namen gelokaliseerd zijn; de bovenstaande Engelse paden gelden voor en-US servers (standaard in productie). Controleer op jouw server met `Get-Counter -ListSet *`.

## Data Collector Set aanmaken met logman en PowerShell

Maak een herbruikbare counter-lijst aan en registreer een Data Collector Set die elke 60 seconden meet en wegschrijft naar een apart datavolume:

```powershell change admin
# Maak map aan op datavolume (niet op C: indien mogelijk)
New-Item -Path "D:\PerfLogs\Baseline" -ItemType Directory -Force | Out-Null

# Schrijf gewenste counters naar configuratiebestand
@"
\Processor(_Total)\% Processor Time
\System\Processor Queue Length
\Memory\Available MBytes
\Memory\Pages/sec
\PhysicalDisk(_Total)\Avg. Disk sec/Read
\PhysicalDisk(_Total)\Avg. Disk sec/Write
\Network Interface(*)\Bytes Total/sec
"@ | Set-Content -Path "D:\PerfLogs\Baseline\counters.txt" -Encoding ASCII

# Maak en start de Data Collector Set (maximaal 500 MB per logbestand)
logman create counter Baseline-SRV01 -cf "D:\PerfLogs\Baseline\counters.txt" -si 00:01:00 -f bincirc -max 500 -o "D:\PerfLogs\Baseline\SRV01_Baseline.blg"
logman start Baseline-SRV01
```

Analyseer een verzamelde `.blg`-set direct met PowerShell om gemiddelden en pieken voor je documentatie te berekenen:

```powershell safe
$samples = Import-Counter -Path "D:\PerfLogs\Baseline\SRV01_Baseline.blg"
$samples.CounterSamples |
    Group-Object Path |
    ForEach-Object {
        $stats = $_.Group | Measure-Object CookedValue -Average -Maximum
        [PSCustomObject]@{
            Counter = $_.Name
            Gemiddelde = [math]::Round($stats.Average, 3)
            Maximum    = [math]::Round($stats.Maximum, 3)
        }
    } | Format-Table -AutoSize
```

## Voorbeeld

Uitvoer van `logman query` en een samenvatting op fileserver `SRV-01.contoso.local` (`10.20.10.5`) na 24 uur meten:

```text output
PS C:\> logman query Baseline-SRV01
Name:                 Baseline-SRV01
Status:               Running
Root Path:            D:\PerfLogs\Baseline\
Sample Interval:      00:01:00
Output Location:      D:\PerfLogs\Baseline\SRV01_Baseline.blg

Counter                                              Gemiddelde  Maximum
-------                                              ----------  -------
\\srv-01\processor(_total)\% processor time              18.420   64.110
\\srv-01\system\processor queue length                    0.610    3.000
\\srv-01\memory\available mbytes                      11420.500 13210.000
\\srv-01\physicaldisk(_total)\avg. disk sec/read          0.004    0.019
\\srv-01\physicaldisk(_total)\avg. disk sec/write         0.006    0.024
```

## Veelvoorkomende fouten

- **Te kort meetvenster kiezen**: een meting van 15 minuten mist ochtend-inlogpieken, geplande taken en nachtelijke back-ups. Meet bij voorkeur 5 tot 7 werkdagen.
- **Logbestanden op het C-volume zonder limiet**: zonder `-f bincirc` en `-max` kan een vergeten Data Collector Set de systeemschijf vullen.
- **Geen context vastleggen**: noteer altijd aantal actieve gebruikers, patchniveau, VM-resources (vCPU/RAM) en draaiende rollen naast de meetwaarden.
- **Te klein sample-interval**: elke seconde meten levert onnodige schijf-I/O en enorme bestanden op; 30 tot 60 seconden is voor een baseline meestal optimaal.

## Controle achteraf

Controleer na 10 minuten of de collector actief draait, het `.blg`-bestand groeit en er geen toegangs- of padfouten in het logboek staan:

```powershell safe
logman query Baseline-SRV01
Get-Item "D:\PerfLogs\Baseline\SRV01_Baseline.blg" | Select-Object Name, Length, LastWriteTime
```
---
id: windows-server-boot-volume-raid1-herstelplan
title: Herstelplan voor een defect boot-volume op RAID-1
category: windows-server
subcategory: Opslag & Continuiteit
description: Gestructureerde herstelprocedure om Windows Server weer op te starten en redundantie te herstellen na uitval van een RAID-1 schijf.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [RAID-1, DiskPart, BCDEdit, WinRE, Windows Server]
tags: [raid-1, mirroring, boot volume, bcdedit, diskpart, winre, disaster recovery, schijfstoring, herstelplan, windows server]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [windows-server-backup-wbadmin, windows-server-performance-baseline-vastleggen, ad-fsmo-rollen-netdom-ntdsutil, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn - Establish boot to RAID-1 volume | https://learn.microsoft.com/en-us/troubleshoot/windows-server/backup-and-storage/establish-boot-to-raid-1-volume | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit herstelplan wanneer een fysieke schijf van een RAID-1 boot-volume (spiegelset) uitvalt of gedegradeerd raakt. Het plan helpt om gecontroleerd door te starten op de gezonde schijf en de mirror zonder dataverlies opnieuw op te bouwen.

## Hardware-RAID versus Windows software-mirroring

Het herstelproces hangt sterk af van of de server hardware-RAID of Windows Dynamic Disk mirroring gebruikt.

| Kenmerk | Hardware-RAID-1 (controller) | Windows software-RAID-1 (Dynamic Disk) |
| :--- | :--- | :--- |
| Zichtbaarheid voor OS | Eén virtuele schijf (`Disk 0`) | Twee dynamische schijven (`Disk 0` en `Disk 1`) |
| Gedrag bij uitval Disk 0 | Controller start transparant door vanaf Disk 1 | UEFI/BCD moet secundaire plex kunnen starten |
| Schijfwissel en rebuild | Hot-swap en rebuild via iDRAC/iLO/RAID-utility | Defecte plex verwijderen en opnieuw `add disk` in DiskPart |
| Grootste risico | Verkeerde bay trekken of tweede schijf valt uit tijdens rebuild | EFI-systeempartitie op tweede schijf niet gesynchroniseerd |

> [!VERIFIEER] Bij UEFI/GPT-servers met Windows software-mirroring spiegelt `Disk Management` de EFI System Partition (ESP) niet automatisch; controleer bij installatie en herstel altijd of de ESP handmatig gekloond is en `bcdboot` een geldige boot-entry heeft aangemaakt.

## Herstelprocedure stap voor stap

Volg deze volgorde en wijzig pas schijven nadat de status en recente back-up zijn geverifieerd:

1. **Controleer recente back-up**: verifieer dat een recente Bare Metal Recovery (BMR) of System State back-up beschikbaar is voordat je schijfacties uitvoert.
2. **Identificeer de defecte schijf**: controleer het serienummer en bay-nummer via de RAID-controller of PowerShell (`Get-PhysicalDisk` / `Get-Disk`).
3. **Start vanaf de gezonde plex (bij software-RAID)**: kies in het UEFI-opstartmenu de secundaire boot-entry wanneer de primaire schijf volledig is uitgevallen.
4. **Verwijder de ontbrekende plex en plaats een identieke of grotere vervangende schijf**: bouw de spiegelset daarna opnieuw op.

Inspecteer eerst schijfstatus, volumes en BCD-configuratie zonder wijzigingen aan te brengen:

```powershell safe
Get-Disk | Select-Object Number, FriendlyName, OperationalStatus, HealthStatus, Size
Get-Volume | Select-Object DriveLetter, FileSystemLabel, HealthStatus, SizeRemaining
bcdedit /enum all
```

Herstel bij Windows software-mirroring de spiegelset en bootbestanden (vervang schijf- en volumenummers door de werkelijke waarden uit `list disk` en `list volume`):

```powershell change admin
# Interactieve DiskPart-commando's (uitvoeren binnen diskpart.exe)
@"
list disk
list volume
select volume 1
break disk=1 nokeep
select disk 1
online disk
convert dynamic
select volume 1
add disk=1
"@ | Out-File -FilePath "C:\Temp\raid1-stappen.txt" -Encoding ASCII

# Herstel UEFI-bootbestanden op het actieve EFI-volume (bijvoorbeeld S:)
bcdboot C:\Windows /s S: /f UEFI
```

## Voorbeeld

Diagnostische uitvoer op server `SRV-01.contoso.local` (`10.20.10.5`) waarbij `Disk 1` is vervangen en de mirror hersteld wordt:

```text output
DISKPART> list disk

  Disk ###  Status         Size     Free     Dyn  Gpt
  --------  -------------  -------  -------  ---  ---
  Disk 0    Online          476 GB      0 B   *    *
  Disk 1    Online          476 GB   476 GB   *    *

DISKPART> list volume

  Volume ###  Ltr  Label        Fs     Type        Size     Status     Info
  ----------  ---  -----------  -----  ----------  -------  ---------  --------
  Volume 1     C   OS           NTFS   Mirror       475 GB  Rebuild    Boot
  Volume 2         SYSTEM       FAT32  Simple       260 MB  Healthy    System
```

## Veelvoorkomende fouten

- **Verkeerde fysieke schijf verwijderen**: controleer altijd het fysieke serienummer en de drive-LED in iDRAC/iLO voordat je een hot-swap schijf uit de server trekt.
- **Herstarten tijdens een actieve rebuild**: wacht tot de status verandert van `Rebuild` naar `Healthy` om extra schijfbelasting of corruptie te voorkomen.
- **Alleen het C-volume spiegelen op UEFI**: zonder werkende EFI-partitie en BCD-entry op de tweede schijf start de server niet zelfstandig op wanneer schijf 0 uitvalt.
- **Vervangende schijf is enkele MB's kleiner**: een vervangende schijf van een ander merk kan net minder sectoren hebben dan het origineel, waardoor `add disk` of hardware-rebuild weigert.

## Controle achteraf

Verifieer dat de status volledig `Healthy` is, controleer het System-eventlog op schijffouten en plan een gecontroleerde herstarttest in een onderhoudsvenster:

```powershell safe
Get-Disk | Select-Object Number, OperationalStatus, HealthStatus
Get-WinEvent -LogName System -MaxEvents 15 |
    Where-Object { $_.ProviderName -in @("disk", "Ntfs", "volmgr") } |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```
---
id: windows-server-hybrid-ad-join-troubleshooting-dsregcmd
title: Hybrid Azure AD Join troubleshooten met dsregcmd
category: windows-server
subcategory: Hybride Identiteit
description: Diagnose en herstel van Hybrid Entra ID Join op domein-joined Windows-systemen met dsregcmd, SCP-controle en gebeurtenislogboeken.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Entra ID, Entra Connect, Active Directory, dsregcmd]
tags: [hybrid ad join, dsregcmd, entra id, entra connect, prt, scp, device registration, troubleshooting, kerberos, windows server]
wp: [B1-K2-W2, P2-K1-W2, P2-K2-W2]
related: [entra-id-gebruikers-groepen-graph, intune-apparaatbeheer-concept, ad-replicatie-repadmin-dcdiag, windows-server-certificate-autoenrollment-troubleshooting]
status: practice
errorcodes: []
source: Microsoft Learn - Troubleshoot devices using dsregcmd | https://learn.microsoft.com/en-us/entra/identity/devices/troubleshoot-device-dsregcmd | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer een on-premises domein-joined server of werkstation niet succesvol Hybrid Entra ID Joined wordt, geen Primary Refresh Token (PRT) ontvangt of fouten geeft bij Conditional Access en Single Sign-On.

## Belangrijkste velden in dsregcmd /status

Start altijd met `dsregcmd /status` in de sessie van de aangemelde gebruiker en vergelijk de kernvelden met deze tabel.

| Veld in dsregcmd | Verwachte waarde | Betekenis bij afwijking |
| :--- | :--- | :--- |
| `AzureAdJoined` | `YES` | Apparaatregistratie in Entra ID is niet voltooid |
| `DomainJoined` | `YES` | On-premises AD-domeinlidmaatschap ontbreekt of is verbroken |
| `AzureAdPrt` | `YES` | Gebruiker heeft geen geldige SSO-token voor Entra ID |
| `TenantName` / `TenantId` | Eigen tenant | Service Connection Point (SCP) ontbreekt of wijst verkeerd |
| `DeviceAuthStatus` | `SUCCESS` | Apparaatobject ontbreekt, is uitgeschakeld of certificaat mismatch |

> [!VERIFIEER] Bij een beheerd domein (Password Hash Sync of Pass-through Authentication) moet Microsoft Entra Connect eerst het computerobject inclusief het attribuut `userCertificate` synchroniseren voordat de registratie op de client kan slagen; bij een gefedereerd domein (AD FS) verloopt dit direct via de federatieserver.

## Diagnosestappen en herregistratie

Controleer de huidige join-status, de Service Connection Point (SCP) in Active Directory, netwerkbereikbaarheid en het registratielogboek:

```powershell safe
# 1. Bekijk volledige status van apparaat en gebruikerstoken
dsregcmd /status

# 2. Controleer bereikbaarheid van Microsoft registratie-eindpunten (TCP 443)
Test-NetConnection -ComputerName "enterpriseregistration.windows.net" -Port 443
Test-NetConnection -ComputerName "login.microsoftonline.com" -Port 443

# 3. Lees recente fouten uit het User Device Registration logboek
Get-WinEvent -LogName "Microsoft-Windows-User Device Registration/Admin" -MaxEvents 15 |
    Format-Table TimeCreated, Id, LevelDisplayName, Message -Wrap
```

Voer indien het apparaat in een kapotte registratiestatus blijft hangen een schone herregistratie uit als lokale administrator:

```powershell change admin
# Ontkoppel huidige Entra ID registratie (laat on-premises AD-join intact)
dsregcmd /leave

# Wacht indien nodig tot de volgende Entra Connect sync of forceer op de sync-server een delta sync
# Start daarna de geplande taak voor automatische herregistratie
Start-ScheduledTask -TaskPath "\Microsoft\Windows\Workplace Join\" -TaskName "Automatic-Device-Join"
```

## Voorbeeld

Vergelijking op `SRV-01.contoso.local` (`10.20.10.5`) na herstel van een ontbrekende OU-sync in Microsoft Entra Connect:

```text output
PS C:\> dsregcmd /status
+----------------------------------------------------------------------+
| Device State                                                         |
+----------------------------------------------------------------------+
             AzureAdJoined : YES
          EnterpriseJoined : NO
              DomainJoined : YES
                DomainName : CONTOSO
+----------------------------------------------------------------------+
| Tenant Details                                                       |
+----------------------------------------------------------------------+
                TenantName : Contoso B.V.
                  TenantId : 4a8d91c0-3b2e-4f10-9c77-12a34b56c789
+----------------------------------------------------------------------+
| SSO State                                                            |
+----------------------------------------------------------------------+
                AzureAdPrt : YES
      AzureAdPrtUpdateTime : 2026-12-02 09:42:11.000 UTC
```

## Veelvoorkomende fouten

- **Computer-OU niet geselecteerd in Entra Connect**: als de OU van de server of client uitgesloten is van synchronisatie, komt het `userCertificate` nooit in Entra ID terecht en blijft `AzureAdJoined` op `NO`.
- **Proxy of TLS-inspectie onderbreekt systeemverkeer**: de registratie draait onder het `SYSTEM`-account; een gebruikersproxy of SSL-interceptie op `enterpriseregistration.windows.net` laat de aanvraag falen.
- **Conflicterende SCP of registerinstelling**: een oude client-side SCP-verwijzing onder `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\CDJ\AAD` overschrijft de AD-SCP en stuurt apparaten naar een verkeerde tenant.
- **Te snel controleren na `dsregcmd /leave`**: in beheerde domeinen is eerst een nieuwe synchronisatieronde van Entra Connect nodig (standaard elke 30 minuten, tenzij handmatig getriggerd).

## Controle achteraf

Meld de gebruiker opnieuw aan (of vergrendel en ontgrendel de sessie) en bevestig dat zowel de apparaatstatus als de PRT op `YES` staan zonder fouten in het logboek:

```powershell safe
dsregcmd /status | Select-String -Pattern "AzureAdJoined|DomainJoined|AzureAdPrt|TenantName"
```
---
id: windows-server-gpo-backup-import-migratietabel
title: GPO back-up, import en migratietabel tussen domeinen
category: windows-server
subcategory: Group Policy
description: Group Policy Objects veilig exporteren, vertalen met een migratietabel (.migtable) en importeren tussen test- en productiedomeinen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [GPO, GPMC, PowerShell, Active Directory]
tags: [gpo, backup-gpo, import-gpo, migratietabel, migtable, gpmc, active directory, migratie, testomgeving, windows server]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W3]
related: [gpo-beheer-powershell, windows-server-certificate-autoenrollment-troubleshooting, ad-gebruikers-groepen-powershell, fileserver-agdlp-smbshare]
status: practice
errorcodes: []
source: Microsoft Learn - Using Migration Tables in GPMC | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn789186(v=ws.11) | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer je een geteste Group Policy wilt overzetten van een acceptatie- of labdomein (bijvoorbeeld `test.contoso.local`) naar productie (`contoso.local`), of wanneer je een GPO met nieuwe groepsnamen en UNC-paden wilt herstellen uit een back-up.

## Wanneer een migratietabel noodzakelijk is

Zonder migratietabel neemt `Import-GPO` verwijzingen naar het brondomein letterlijk over, waardoor rechten of paden in het doeldomein niet werken.

| Objecttype in GPO | Zonder `.migtable` in nieuw domein | Met `.migtable` vertaling |
| :--- | :--- | :--- |
| Beveiligingsgroepen (SID) | Onbekende SID of mislukte import | Koppelt brongroep aan doelgroep in `contoso.local` |
| UNC-paden (scripts/software) | Blijft wijzen naar `\\SRV-TEST\Share` | Vertaalt naar `\\SRV-01\Share` in productie |
| Gebruikers- en service-accounts | Account bestaat niet in doeldomein | Vertaalt naar geldig domeinaccount |
| Lokale ingebouwde groepen | Blijft geldig (`BUILTIN\Administrators`) | Geen vertaling nodig (well-known SID) |

> [!VERIFIEER] `Backup-GPO` en `Import-GPO` nemen instellingen en machtigingen mee, maar **niet** de GPO-koppelingen (links) naar OU's en **niet** gekoppelde WMI-filters. Koppel de GPO en eventuele WMI-filters na import opnieuw in het doeldomein.

## Back-up maken, migratietabel opstellen en importeren

Maak eerst een back-up van de bron-GPO (en maak bij overschrijven altijd ook een back-up van het huidige productie-GPO):

```powershell change admin
Import-Module GroupPolicy

# Maak back-upmap aan en exporteer de bron-GPO
New-Item -Path "C:\GPO-Backups\2026-12" -ItemType Directory -Force | Out-Null
Backup-GPO -Name "SEC-Server-Hardening" -Path "C:\GPO-Backups\2026-12" -Comment "Goedgekeurd in testdomein"
```

Maak in GPMC (via `Open Migration Table Editor`) of als XML-bestand een migratietabel `prod-mapping.migtable` aan die domeingroepen en UNC-paden vertaalt:

```xml safe
<?xml version="1.0" encoding="utf-16"?>
<MigrationTable xmlns:xsd="http://www.w3.org/2001/XMLSchema"
                xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
                xmlns="http://www.microsoft.com/GroupPolicy/GPOOperations/MigrationTable">
  <Mapping>
    <Type>GlobalGroup</Type>
    <Source>TEST\GG-ServerAdmins</Source>
    <Destination>CONTOSO\GG-ServerAdmins</Destination>
  </Mapping>
  <Mapping>
    <Type>UNCPath</Type>
    <Source>\\SRV-TEST.test.contoso.local\Scripts</Source>
    <Destination>\\SRV-01.contoso.local\Scripts</Destination>
  </Mapping>
</MigrationTable>
```

Importeer de back-up in een nieuw of bestaand doel-GPO met toepassing van de migratietabel en koppel deze eerst aan een pilot-OU:

```powershell change admin
# Importeer instellingen met vertaling naar productie-objecten
Import-GPO -BackupGpoName "SEC-Server-Hardening" `
           -TargetName "SEC-Server-Hardening" `
           -Path "C:\GPO-Backups\2026-12" `
           -MigrationTable "C:\GPO-Backups\2026-12\prod-mapping.migtable" `
           -CreateIfNeeded

# Koppel de GPO eerst aan een pilot-OU voor validatie
New-GPLink -Name "SEC-Server-Hardening" -Target "OU=Pilot-Servers,DC=contoso,DC=local" -LinkEnabled Yes
```

## Voorbeeld

Uitvoer van een back-up en import op domeincontroller `DC-01.contoso.local` (`10.20.10.5`):

```text output
PS C:\> Import-GPO -BackupGpoName "SEC-Server-Hardening" -TargetName "SEC-Server-Hardening" -Path "C:\GPO-Backups\2026-12" -MigrationTable "C:\GPO-Backups\2026-12\prod-mapping.migtable" -CreateIfNeeded

DisplayName      : SEC-Server-Hardening
DomainName       : contoso.local
Owner            : CONTOSO\Domain Admins
Id               : 7c31b2a4-8e90-4d15-a20f-5b6c7d8e9f01
GpoStatus        : AllSettingsEnabled
CreationTime     : 02-12-2026 11:15:08
ModificationTime : 02-12-2026 11:15:11
```

## Veelvoorkomende fouten

- **Importeren zonder migratietabel tussen domeinen**: UNC-paden blijven verwijzen naar de testserver en groepen uit het brondomein blijven als onoplosbare SID's achter in Restricted Groups of User Rights Assignment.
- **Productie-GPO overschrijven zonder eigen back-up**: `Import-GPO` vervangt alle bestaande instellingen in het doel-GPO volledig; maak dus altijd eerst een productie-back-up met `Backup-GPO`.
- **Vergeten van WMI-filters en GPO-links**: na `Import-GPO` staat het nieuwe GPO los in `Group Policy Objects` en heeft het geen effect totdat links en eventuele WMI-filters opnieuw zijn ingesteld.
- **Onvolledige migratietabel**: als een in de GPO gebruikt account ontbreekt in de `.migtable`, mislukt de import (bij strikte validatie) of valt de verwijzing weg.

## Controle achteraf

Genereer een HTML-rapport van het geïmporteerde GPO om alle vertaalde groepen en UNC-paden te controleren en test de toepassing op een server in de pilot-OU:

```powershell safe
Get-GPOReport -Name "SEC-Server-Hardening" -ReportType Html -Path "C:\GPO-Backups\2026-12\controle.html"
Get-GPInheritance -Target "OU=Pilot-Servers,DC=contoso,DC=local" | Select-Object -ExpandProperty GpoLinks
```
