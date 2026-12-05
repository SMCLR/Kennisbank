---
id: windows-server-abe-access-based-enumeration
title: Access-Based Enumeration (ABE) op SMB-shares inschakelen
category: windows-server
subcategory: Fileserver
description: Met Access-Based Enumeration zien gebruikers in een share alleen de mappen en bestanden waarvoor ze leesrechten hebben; zo schakel je ABE in en controleer je het met PowerShell.
kind: procedure
platform: Windows Server 2016/2019/2022
version: FolderEnumerationMode bestaat in de SmbShare-module sinds Windows Server 2012
difficulty: gemiddeld
tech: [SMB, PowerShell, NTFS, Windows Server]
tags: [abe, access-based enumeration, folderenumerationmode, Set-SmbShare, Get-SmbShare, mappen verbergen, hide folders, fileserver, share, onzichtbare mappen, enumeration, afdelingsmappen]
wp: [B1-K2-W1, B1-K2-W2]
related: [fileserver-agdlp-smbshare, ntfs-rechten-icacls, windows-server-share-ntfs-effectieve-rechten, dfs-namespaces-en-replicatie]
rights: Lokale administrator op de fileserver
status: general
errorcodes: []
source: Microsoft Learn - Windows Server | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Op een gedeelde map met per afdeling een submap ziet iedere gebruiker standaard alle mappen, ook die hij niet kan openen. Met Access-Based Enumeration (ABE) toont de server een item alleen als de gebruiker er minstens leesrechten (NTFS) op heeft. ABE is geen beveiliging maar een opschoning van de weergave: de rechten zelf blijven bepalend.

## Wanneer gebruiken

- Een share met honderden mappen waarin elk team maar een paar mappen mag openen.
- Klachten als "ik zie de map Salaris, maar krijg Toegang geweigerd".
- Je wilt voorkomen dat mapnamen (bijvoorbeeld namen van klanten of personen) zichtbaar zijn voor iedereen.

> [!LET OP] ABE verbergt alleen items via SMB, op de share waarop het is ingeschakeld. Wie lokaal of via een andere share zonder ABE bij dezelfde map kan, ziet de namen wel. Het is dus geen vervanging van goede NTFS-rechten.

## Commando's

Huidige modus van alle shares bekijken (alleen lezen).

```powershell safe
Get-SmbShare | Select-Object Name, Path, FolderEnumerationMode
```

ABE inschakelen op een share.

```powershell change admin
Set-SmbShare -Name "Afdelingen" -FolderEnumerationMode AccessBased -Force
```

Terugzetten naar de standaardweergave (alles zichtbaar).

```powershell change admin
Set-SmbShare -Name "Afdelingen" -FolderEnumerationMode Unrestricted -Force
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Name` | Naam van de share (niet het pad) |
| `-FolderEnumerationMode` | `AccessBased` of `Unrestricted` |
| `-Force` | Onderdrukt de bevestigingsvraag |

## Voorbeeld

Share `Afdelingen` (pad `D:\Shares\Afdelingen`) bevat de mappen `Finance`, `HR` en `ICT`. Gebruiker `jdevries` zit alleen in de groep met leesrechten op `ICT`.

```powershell change admin
Set-SmbShare -Name "Afdelingen" -FolderEnumerationMode AccessBased -Force
Get-SmbShare -Name "Afdelingen" | Select-Object Name, FolderEnumerationMode
```

## Verwachte uitvoer

```text output
Name       FolderEnumerationMode
----       ---------------------
Afdelingen AccessBased
```

Na het opnieuw openen van `\\FS01\Afdelingen` ziet `jdevries` alleen de map `ICT`.

## Veelvoorkomende fouten

- **Gebruiker ziet nog steeds alle mappen.** De gebruiker heeft via een brede groep (bijvoorbeeld Everyone of Authenticated Users) leesrechten op de submappen. ABE volgt de NTFS-rechten, niet de bedoeling.
- **Geen effect na instellen.** De client heeft een oude weergave in de cache; ververs de verkenner of verbind opnieuw.
- **Mappen verdwijnen voor een beheerder.** Controleer of het beheerdersaccount echt leesrechten heeft; vooral na het verwijderen van overerving kan een map onzichtbaar worden.
- **Trage mapweergave op zeer grote shares.** ABE moet per item de rechten controleren; houd mappen overzichtelijk.

## Controle achteraf

1. `Get-SmbShare` toont `AccessBased` voor de share.
2. Test met een gewoon gebruikersaccount (niet als beheerder) via `\\server\share`.
3. Controleer de NTFS-rechten van een verborgen map met `icacls D:\Shares\Afdelingen\HR`.

## Waarschuwingen

> [!TIP] Test eerst op een testshare of met een testgebruiker; ABE verandert wat gebruikers zien en kan servicedeskvragen veroorzaken als mensen "hun" map ineens niet meer vinden door te brede of te smalle rechten.

> [!INFO] Gebruik je DFS Namespaces, controleer dan ook de instellingen op namespaceniveau; zie het artikel over DFS Namespaces en Replication.

---
id: windows-server-share-ntfs-effectieve-rechten
title: Share-rechten en NTFS-rechten combineren en effectieve toegang controleren
category: windows-server
subcategory: Fileserver
description: Hoe share-permissies en NTFS-permissies samenwerken (de strengste wint), hoe je beide uitleest met PowerShell en icacls en hoe je Toegang geweigerd diagnosticeert.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [SMB, NTFS, PowerShell, icacls]
tags: [share permissions, ntfs permissions, effectieve rechten, effective access, Get-SmbShareAccess, Grant-SmbShareAccess, icacls, toegang geweigerd, access denied, share rechten, delen, Get-Acl]
wp: [B1-K2-W1, B1-K2-W2]
related: [fileserver-agdlp-smbshare, ntfs-rechten-icacls, windows-server-abe-access-based-enumeration, netwerkshares-net-use-smbshare]
rights: Lokale administrator op de fileserver
status: general
errorcodes: [Toegang geweigerd, Access is denied]
source: Microsoft Learn - SmbShare module | https://learn.microsoft.com/en-us/powershell/module/smbshare/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Bij toegang via het netwerk gelden twee sets rechten: die van de share en die van het NTFS-bestandssysteem. De effectieve toegang is de **strengste** combinatie van beide. Dit artikel laat zien hoe je beide uitleest en een "Toegang geweigerd" systematisch oplost.

## Wanneer gebruiken

- Een gebruiker krijgt "Toegang geweigerd" op `\\FS01\Data`, terwijl de NTFS-rechten kloppen.
- Een gebruiker kan wel lezen maar niet schrijven.
- Je wilt weten of de share te ruim of te krap is ingesteld.

## Commando's

Share-rechten van een share lezen.

```powershell safe
Get-SmbShareAccess -Name "Data"
```

NTFS-rechten van de onderliggende map lezen.

```cmd safe
icacls D:\Shares\Data
```

```powershell safe
(Get-Acl D:\Shares\Data).Access | Select-Object IdentityReference, FileSystemRights, AccessControlType, IsInherited
```

Share-recht toekennen of wijzigen.

```powershell change admin
Grant-SmbShareAccess -Name "Data" -AccountName "CONTOSO\GG_Data_RW" -AccessRight Change -Force
```

Een bestaand share-recht intrekken.

```powershell change admin
Revoke-SmbShareAccess -Name "Data" -AccountName "Everyone" -Force
```

Wie heeft sessies of bestanden open (alleen lezen).

```powershell safe
Get-SmbSession | Select-Object ClientComputerName, ClientUserName
Get-SmbOpenFile | Select-Object ClientUserName, Path
```

## Parameters

| Onderdeel | Waarden |
| --- | --- |
| `-AccessRight` | `Full`, `Change`, `Read` |
| `-AccountName` | Domein\groep of gebruiker |
| Regel | Share en NTFS moeten beide toestaan; Deny wint van Allow |

## Voorbeeld

Gebruiker `jdevries` zit in `GG_Data_RW`. NTFS geeft die groep Modify, de share geeft `Authenticated Users` Read. Resultaat: alleen lezen, want de share is strenger. Oplossing: geef de share `Change` aan `GG_Data_RW` of zet de share op Full voor de juiste groepen en regel de rest via NTFS.

## Verwachte uitvoer

```text output
Name Scope AccountName        AccessControlType AccessRight
---- ----- -----------        ----------------- -----------
Data *     CONTOSO\GG_Data_RW Allow             Change
```

## Veelvoorkomende fouten

- Gebruiker is pas lid geworden van een groep maar heeft zijn token niet ververst: opnieuw aanmelden.
- Een expliciete Deny op een van beide lagen.
- De share wijst naar een andere map dan je denkt: controleer `Get-SmbShare -Name Data | Select-Object Path`.
- Domeinnaam in de groepsnaam verkeerd gespeld.

## Controle achteraf

1. Test met het echte gebruikersaccount, niet met een beheerder.
2. Controleer in de verkenner onder Eigenschappen, Beveiliging, Geavanceerd, het tabblad Effectieve toegang.
3. Controleer na een wijziging dat `Get-SmbShareAccess` het verwachte resultaat toont.

## Waarschuwingen

> [!TIP] Een veelgebruikte werkwijze is share-rechten ruim (bijvoorbeeld Change voor de juiste groepen) en de fijnmazige rechten via NTFS. Dan beheer je op een plek.

> [!WAARSCHUWING] Verwijder nooit het recht van Administrators of SYSTEM op de NTFS-map; backup en beheer kunnen dan uitvallen.

---
id: fsrm-quota-file-screening-beheer
title: FSRM: quota's en file screening instellen op een fileserver
category: windows-server
subcategory: Fileserver
description: File Server Resource Manager installeren en gebruiken voor mapquota, bestandsfilters (file screens) en rapportage met de FSRM-cmdlets.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [FSRM, PowerShell, Windows Server]
tags: [fsrm, file server resource manager, quota, mapquota, file screen, file screening, bestandsfilter, soft quota, hard quota, FS-Resource-Manager, New-FsrmQuota, New-FsrmFileScreen, New-FsrmFileGroup, opslagbeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [fileserver-agdlp-smbshare, windows-server-rollen-installeren, windows-server-storage-spaces-dedup, windows-server-share-ntfs-effectieve-rechten]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - File Server Resource Manager | https://learn.microsoft.com/en-us/windows-server/storage/fsrm/fsrm-overview | unverified | niet live gecontroleerd
---
## Doel

FSRM is een serverrol waarmee je opslag op een fileserver beheert: quota op mappen of volumes, file screens die bepaalde bestandstypen blokkeren of melden, en opslagrapporten.

## Wanneer gebruiken

- Thuismappen mogen maximaal 5 GB zijn.
- Op een afdelingsshare mogen geen mediabestanden of installers worden opgeslagen.
- Je wilt een melding krijgen voordat een map vol zit.

## Commando's

Rol installeren.

```powershell change admin
Install-WindowsFeature -Name FS-Resource-Manager -IncludeManagementTools
```

Quotasjabloon en quota aanmaken. Een quota is standaard hard (blokkeert schrijven bij overschrijding); met `-SoftLimit` wordt alleen gerapporteerd.

```powershell change admin
New-FsrmQuotaTemplate -Name "Thuismap 5GB" -Size 5GB
New-FsrmQuota -Path "D:\Shares\Home\jdevries" -Template "Thuismap 5GB"
```

Quota's bekijken.

```powershell safe
Get-FsrmQuota | Select-Object Path, Size, Usage, SoftLimit
```

Bestandsgroep en file screen aanmaken. Een actieve screen blokkeert, een passieve meldt alleen.

```powershell change admin
New-FsrmFileGroup -Name "Mediabestanden eigen" -IncludePattern @("*.mp3","*.mp4","*.mkv")
New-FsrmFileScreenTemplate -Name "Blokkeer media" -Active -IncludeGroup "Mediabestanden eigen"
New-FsrmFileScreen -Path "D:\Shares\Afdelingen" -Template "Blokkeer media"
```

File screens bekijken.

```powershell safe
Get-FsrmFileScreen | Select-Object Path, Active
```

## Parameters

| Cmdlet / parameter | Betekenis |
| --- | --- |
| `-Size` | Quotagrootte, bijvoorbeeld `5GB` |
| `-SoftLimit` | Alleen melden, niet blokkeren |
| `-Active` | File screen blokkeert; zonder is hij passief |
| `-IncludePattern` | Bestandspatronen van de groep |

## Voorbeeld

Een share voor de afdeling Verkoop mag geen `*.mkv` bevatten. Met bovenstaande sjabloon wordt het opslaan geweigerd en krijgt de gebruiker een foutmelding.

## Verwachte uitvoer

```text output
Path                    Size       Usage  SoftLimit
----                    ----       -----  ---------
D:\Shares\Home\jdevries 5368709120 123456 False
```

## Veelvoorkomende fouten

- Quota op een map die al groter is dan de limiet: nieuwe schrijfacties falen direct.
- File screen is actief terwijl legitieme bestanden worden geblokkeerd; begin passief en meet eerst.
- Quota's gelden op de map, niet per gebruiker: gebruik per gebruiker een aparte map of een automatisch quota.
- E-mailmeldingen werken niet omdat de SMTP-instellingen in FSRM niet zijn ingesteld.

## Controle achteraf

1. Kopieer als testgebruiker een geblokkeerd bestand naar de map.
2. Controleer `Get-FsrmQuota` na schrijfacties.
3. Bekijk de eventlogs van FSRM voor meldingen.

## Waarschuwingen

> [!WAARSCHUWING] Een file screen blokkeert alleen op bestandsnaam/extensie, niet op inhoud. Een hernoemd bestand komt er wel doorheen. Het is dus geen malwarebeveiliging.

> [!TIP] Gebruik quotasjablonen: een wijziging in het sjabloon kan op alle gekoppelde quota worden doorgevoerd.

---
id: windows-server-shadow-copies-vorige-versies
title: Shadow Copies en Vorige versies op een fileserver beheren met vssadmin
category: windows-server
subcategory: Fileserver
description: Schaduwkopieen (Volume Shadow Copy) van een volume bekijken, de ruimte instellen en gebruikers laten herstellen via Vorige versies.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [VSS, vssadmin, Windows Server, NTFS]
tags: [shadow copies, schaduwkopieen, vorige versies, previous versions, vssadmin, volume shadow copy, shadowstorage, bestand herstellen, per ongeluk verwijderd, fileserver, resize shadowstorage]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-backup-wbadmin, fileserver-agdlp-smbshare, windows-server-vss-writers-diagnose, windows-server-share-ntfs-effectieve-rechten]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - vssadmin | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/vssadmin | unverified | niet live gecontroleerd
---
## Doel

Met schaduwkopieen maakt Windows momentopnamen van een volume. Gebruikers kunnen via Eigenschappen, tabblad **Vorige versies**, een verwijderd of overschreven bestand zelf terughalen zonder beheerder of backup.

## Wanneer gebruiken

- Gebruikers verwijderen of overschrijven regelmatig bestanden op een share.
- Je wilt een eerste, snelle herstelmogelijkheid naast de backup.

> [!WAARSCHUWING] Schaduwkopieen zijn geen backup. Ze staan op dezelfde schijf; bij een defecte schijf of volumeverlies zijn ze ook weg. Ze nemen ruimte in en oudere kopieen worden bij ruimtegebrek automatisch verwijderd.

## Commando's

Schaduwkopieen en de opslagruimte bekijken (alleen lezen).

```cmd safe
vssadmin list shadows
vssadmin list shadowstorage
```

Maximale opslag voor schaduwkopieen van volume D: instellen.

```cmd change admin
vssadmin resize shadowstorage /for=D: /on=D: /maxsize=20GB
```

Direct een schaduwkopie maken (op serverversies).

```cmd change admin
vssadmin create shadow /for=D:
```

Oudste schaduwkopie van een volume verwijderen.

```cmd danger admin
vssadmin delete shadows /for=D: /oldest
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `/for=` | Volume waarvoor de opdracht geldt |
| `/on=` | Volume waarop de schaduwkopieen worden bewaard |
| `/maxsize=` | Bovengrens van opslag (`UNBOUNDED` voor geen limiet) |
| `/oldest` | Alleen de oudste kopie verwijderen |

Inschakelen en plannen doe je meestal in de GUI: Verkenner, rechtsklik op het volume, Eigenschappen, tabblad Schaduwkopieen (Shadow Copies), Inschakelen en Instellingen.

## Voorbeeld

Volume `D:` met de shares krijgt een limiet van 20 GB. Daarna kan een gebruiker met rechtsklik op de map `Projecten` een eerdere versie kiezen en het bestand kopieren.

## Verwachte uitvoer

```text output
Shadow Copy Storage association
   For volume: (D:)\\?\Volume{...}\
   Shadow Copy Storage volume: (D:)\\?\Volume{...}\
   Used Shadow Copy Storage space: 1.2 GB
   Allocated Shadow Copy Storage space: 1.5 GB
   Maximum Shadow Copy Storage space: 20 GB
```

## Veelvoorkomende fouten

- Er zijn geen versies zichtbaar: schaduwkopieen zijn niet ingeschakeld voor het volume of het schema is niet actief.
- Bestanden verdwijnen uit de lijst: de opslaglimiet is te krap en oudere kopieen zijn verwijderd.
- Het resizen faalt: het volume is te klein of de VSS-service is niet beschikbaar.

## Controle achteraf

1. `vssadmin list shadows` toont recente kopieen.
2. Test het herstellen met een testbestand: verwijderen en terughalen via Vorige versies.
3. Zorg dat een echte backup (zie het artikel over Windows Server Backup) bestaat.

## Waarschuwingen

> [!GEVAAR] `vssadmin delete shadows /all` verwijdert alle herstelpunten op het volume en kan niet ongedaan worden gemaakt. Gebruik het niet zonder expliciete reden.

---
id: windows-server-vss-writers-diagnose
title: VSS-writers en -providers controleren bij mislukte back-ups
category: windows-server
subcategory: Back-up en herstel
description: Met vssadmin list writers de status van VSS-writers controleren, vastgelopen writers herkennen en de vervolgstappen bij mislukte back-ups bepalen.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [VSS, vssadmin, Windows Server Backup, Event Viewer]
tags: [vss, vssadmin list writers, volume shadow copy, vss writer, failed, retryable error, backup mislukt, provider, application-consistent, snapshot, vss error]
wp: [B1-K2-W2, B1-K3-W1]
related: [windows-server-backup-wbadmin, windows-server-shadow-copies-vorige-versies, hyperv-backup-herstel-windows-server-backup, windows-server-diagnosepad-service-start-niet]
rights: Lokale administrator
status: general
errorcodes: [Retryable error, Failed]
source: Microsoft Learn - vssadmin list writers | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/vssadmin-list-writers | unverified | niet live gecontroleerd
---
## Doel

Back-upprogramma's gebruiken Volume Shadow Copy Service (VSS) om consistente momentopnamen te maken. Veel toepassingen (SQL, Hyper-V, Active Directory, systeemstatus) hebben een VSS-writer. Staat een writer in een foutstatus, dan mislukt de back-up. Dit artikel laat zien hoe je dat vaststelt.

## Wanneer gebruiken

- Windows Server Backup of een back-uppakket meldt een VSS-fout.
- Een back-up is wisselend succesvol en mislukt vaak op dezelfde toepassing.

## Commando's

Alle writers met status en laatste fout.

```cmd safe
vssadmin list writers
```

Providers en volumes bekijken.

```cmd safe
vssadmin list providers
vssadmin list volumes
```

Schaduwopslag bekijken.

```cmd safe
vssadmin list shadowstorage
```

Servicestatus van VSS.

```powershell safe
Get-Service VSS | Select-Object Name, Status, StartType
```

Recente VSS-meldingen uit de Application-log.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='VSS'} -MaxEvents 20 | Select-Object TimeCreated, Id, Message
```

## Parameters

| Veld in uitvoer | Betekenis |
| --- | --- |
| Writer name | Naam van de toepassing |
| State | Normaal `Stable`; een foutstatus wijst op een probleem |
| Last error | Normaal `No error`; anders de laatste foutmelding |

## Voorbeeld

Na een mislukte back-up toont `vssadmin list writers` voor een toepassingswriter een foutstatus met "Retryable error". Herstart de service van die toepassing in een onderhoudsvenster en voer de lijst opnieuw uit. Bij een SQL-server is dat de SQL Server VSS Writer-service.

```powershell change admin
Restart-Service -Name "SQLWriter"
```

## Verwachte uitvoer

```text output
Writer name: 'System Writer'
   State: [1] Stable
   Last error: No error
```

## Veelvoorkomende fouten

- Writer blijft in een foutstatus na een herstart van de service: een herstart van de server is nodig.
- Te weinig vrije ruimte op het volume voor schaduwopslag.
- Twee back-upproducten (bijvoorbeeld een agent en Windows Server Backup) gebruiken tegelijk VSS en beinvloeden elkaar.
- Een VSS-provider van een derde partij interfereert; bekijk `vssadmin list providers`.

## Controle achteraf

1. Voer `vssadmin list writers` opnieuw uit: alle writers `Stable` en `No error`.
2. Start de back-up handmatig opnieuw en controleer het resultaat.
3. Controleer de back-uplog en de Application-eventlog.

## Waarschuwingen

> [!WAARSCHUWING] Herstart services van productietoepassingen (SQL, Exchange, Hyper-V) alleen in een onderhoudsvenster; dit onderbreekt de toepassing.

> [!INFO] Welke service bij welke writer hoort verschilt per toepassing; zoek de servicenaam in de documentatie van de leverancier.

---
id: windows-server-iscsi-target-concept-inrichten
title: iSCSI Target Server: concept en inrichten met PowerShell (target en initiator)
category: windows-server
subcategory: Opslag
description: Wat een iSCSI-target is, hoe je op Windows Server een virtuele iSCSI-schijf aanbiedt en hoe een andere server (initiator) er verbinding mee maakt.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [iSCSI, PowerShell, Windows Server, Storage]
tags: [iscsi, iscsi target, iscsi initiator, iqn, New-IscsiVirtualDisk, New-IscsiServerTarget, Connect-IscsiTarget, san, blokopslag, block storage, FS-iSCSITarget-Server, poort 3260, msiscsi]
wp: [B1-K2-W1, B1-K2-W2]
related: [iscsi-nas-san-concepten, windows-server-storage-spaces-dedup, windows-server-disk-initialiseren-powershell, failover-clustering-concept-quorum, windows-server-rollen-installeren]
rights: Lokale administrator op target en initiator
status: general
errorcodes: []
source: Microsoft Learn - iSCSI Target Server overview | https://learn.microsoft.com/en-us/windows-server/storage/iscsi/iscsi-target-server-overview | unverified | niet live gecontroleerd
---
## Doel

iSCSI biedt blokopslag aan over het netwerk (TCP, standaardpoort 3260). De **target** (server met schijfruimte) biedt virtuele schijven aan; de **initiator** (client) verbindt en ziet een gewone schijf. Windows Server kan target zijn met de rol-service iSCSI Target Server, bijvoorbeeld voor testomgevingen of gedeelde schijven voor een cluster.

## Wanneer gebruiken

- Een testcluster heeft gedeelde schijven nodig zonder SAN.
- Een server heeft extra blokopslag nodig van een andere server.

> [!LET OP] Gebruik bij voorkeur een apart netwerk of VLAN voor iSCSI en beperk toegang met initiator-IDs. iSCSI-verkeer is standaard niet versleuteld.

## Commando's

Op de **target**: rol-service installeren.

```powershell change admin
Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools
```

Virtuele schijf maken, target maken en koppelen. De IQN van de initiator vind je op de initiator zelf.

```powershell change admin
New-IscsiVirtualDisk -Path "D:\iSCSIVirtualDisks\Data01.vhdx" -SizeBytes 100GB
New-IscsiServerTarget -TargetName "Target-APP01" -InitiatorIds "IQN:iqn.1991-05.com.microsoft:app01.contoso.local"
Add-IscsiVirtualDiskTargetMapping -TargetName "Target-APP01" -Path "D:\iSCSIVirtualDisks\Data01.vhdx"
```

Targets en schijven bekijken.

```powershell safe
Get-IscsiServerTarget
Get-IscsiVirtualDisk
```

Op de **initiator**: service starten en verbinden.

```powershell change admin
Set-Service -Name MSiSCSI -StartupType Automatic
Start-Service -Name MSiSCSI
New-IscsiTargetPortal -TargetPortalAddress "192.168.10.30"
Get-IscsiTarget
```

```powershell change admin
Connect-IscsiTarget -NodeAddress "iqn.1991-05.com.microsoft:fs01-target-app01-target" -IsPersistent $true
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-SizeBytes` | Grootte van de virtuele schijf |
| `-InitiatorIds` | Welke initiators toegang hebben (IQN, IP of DNS-naam) |
| `-IsPersistent` | Verbinding herstelt na herstart |

## Voorbeeld

Server `FS01` (`192.168.10.30`) biedt een 100 GB-schijf aan `APP01`. Na `Connect-IscsiTarget` verschijnt op `APP01` een nieuwe, nog offline of ongeinitialiseerde schijf. Initialiseer en formatteer die zoals beschreven in het artikel over schijfbeheer met PowerShell.

## Verwachte uitvoer

```text output
TargetName   Status
----------   ------
Target-APP01 Connected
```

## Veelvoorkomende fouten

- Initiator ziet geen target: firewall blokkeert TCP 3260 of de IQN in `-InitiatorIds` klopt niet.
- Verbinding is na herstart weg: `-IsPersistent` niet gebruikt.
- Dezelfde schijf wordt door twee servers tegelijk gemount zonder cluster: dit corrumpeert het bestandssysteem.
- De virtuele schijf staat op hetzelfde volume als het systeem en loopt vol.

## Controle achteraf

1. `Get-IscsiConnection` op de initiator toont een actieve verbinding.
2. `Get-Disk` toont de nieuwe schijf.
3. Controleer na een herstart of de verbinding terugkomt.

## Waarschuwingen

> [!GEVAAR] Koppel een iSCSI-schijf nooit tegelijk aan meerdere servers met een gewoon NTFS-volume. Alleen een cluster (CSV of gedeelde clusterschijf) mag dat.

---
id: windows-server-disk-initialiseren-powershell
title: Schijven initialiseren, partitioneren en formatteren met de Storage-cmdlets
category: windows-server
subcategory: Opslag
description: Een nieuwe of extra schijf op Windows Server online brengen, initialiseren (GPT), partitioneren en formatteren met Get-Disk, Initialize-Disk, New-Partition en Format-Volume.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [PowerShell, Storage module, NTFS, GPT]
tags: [get-disk, initialize-disk, new-partition, format-volume, gpt, mbr, schijf toevoegen, nieuwe schijf, offline schijf, set-disk, get-volume, clear-disk, allocation unit size, 64k, disk management]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-diskpart-schijfbeheer, windows-server-storage-spaces-dedup, windows-server-iscsi-target-concept-inrichten, windows-server-diagnosepad-disk-vol, windows-server-chkdsk-repair-volume]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - Storage module | https://learn.microsoft.com/en-us/powershell/module/storage/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Een nieuw toegevoegde schijf (VMDK, VHDX of fysiek) moet worden geinitialiseerd, gepartitioneerd en geformatteerd voordat je er bestanden op kunt zetten. Met de Storage-cmdlets doe je dat scriptbaar en reproduceerbaar.

## Wanneer gebruiken

- Je hebt een data-schijf aan een VM gekoppeld.
- Een schijf staat offline of is alleen-lezen na koppeling.
- Je wilt inrichting op Server Core zonder GUI.

## Commando's

Overzicht (alleen lezen). Kijk altijd goed naar nummer, grootte en partitiestijl.

```powershell safe
Get-Disk | Select-Object Number, FriendlyName, Size, PartitionStyle, OperationalStatus, IsOffline, IsReadOnly
Get-Partition
Get-Volume
```

Schijf online brengen en schrijfbaar maken (indien nodig).

```powershell change admin
Set-Disk -Number 1 -IsOffline $false
Set-Disk -Number 1 -IsReadOnly $false
```

Initialiseren, partitioneren en formatteren. Het nummer moet de **nieuwe** lege schijf zijn.

```powershell change admin
Initialize-Disk -Number 1 -PartitionStyle GPT
New-Partition -DiskNumber 1 -UseMaximumSize -AssignDriveLetter
Format-Volume -DriveLetter E -FileSystem NTFS -NewFileSystemLabel "Data" -Confirm:$false
```

Alle gegevens en partities van een schijf wissen.

```powershell danger admin
Clear-Disk -Number 1 -RemoveData -Confirm:$false
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-PartitionStyle` | `GPT` (aanbevolen, boven 2 TB verplicht) of `MBR` |
| `-UseMaximumSize` | Gebruik alle vrije ruimte |
| `-AssignDriveLetter` | Wijs automatisch een letter toe |
| `-AllocationUnitSize` | Clustergrootte van `Format-Volume`, bijvoorbeeld `65536` voor bepaalde toepassingen |
| `-RemoveData` | Wist ook partities met gegevens |

## Voorbeeld

Een 200 GB-schijf met nummer 1 is nieuw. Na de drie commando's staat er een volume `E:` met label `Data`.

```powershell safe
Get-Volume -DriveLetter E | Select-Object DriveLetter, FileSystemLabel, FileSystem, Size, SizeRemaining
```

## Verwachte uitvoer

```text output
DriveLetter FileSystemLabel FileSystem Size         SizeRemaining
----------- --------------- ---------- ----         -------------
E           Data            NTFS       214638022656 214530465792
```

## Veelvoorkomende fouten

- Verkeerd schijfnummer gebruikt: `Clear-Disk` of formatteren op de verkeerde schijf wist productiegegevens. Controleer eerst grootte en `PartitionStyle`.
- `Initialize-Disk` meldt dat de schijf al is geinitialiseerd: de schijf bevat al partities; wis niet blind.
- Schijf is offline: gebruik `Set-Disk -IsOffline $false`.
- Schijf is read-only: komt bij gedeelde of gekloonde schijven voor; zet `IsReadOnly` op `$false`.

## Controle achteraf

1. `Get-Volume` toont het volume met het juiste bestandssysteem.
2. Maak een testbestand op de nieuwe schijf.
3. Leg schijfnummer, letter en doel vast in de serverdocumentatie.

## Waarschuwingen

> [!GEVAAR] `Clear-Disk`, `Format-Volume` en `Initialize-Disk` op een schijf met gegevens zijn destructief. Controleer schijfnummer en grootte, en zorg voor een geteste back-up.

---
id: windows-server-chkdsk-repair-volume
title: Bestandssysteemcontrole met chkdsk en Repair-Volume op een server
category: windows-server
subcategory: Opslag
description: Een NTFS-volume controleren en herstellen met chkdsk of Repair-Volume, het verschil tussen online scan en offline herstel, en waarop je let bij productieservers.
kind: command
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [chkdsk, Repair-Volume, NTFS, PowerShell]
tags: [chkdsk, repair-volume, ntfs, bestandssysteem, scan, spotfix, offlinescanandfix, schijffout, dirty bit, corruptie, fsutil, volume dirty]
wp: [B1-K2-W2]
related: [windows-server-disk-initialiseren-powershell, windows-server-diagnosepad-disk-vol, sfc-dism-systeembestanden-herstellen, windows-server-backup-wbadmin]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - chkdsk | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/chkdsk | unverified | niet live gecontroleerd
---
## Doel

Bij een vermoeden van bestandssysteemfouten controleer je een volume met `chkdsk` of het PowerShell-equivalent `Repair-Volume`. Op NTFS kun je online scannen (zonder het volume te ontkoppelen) en gericht herstel plannen.

## Wanneer gebruiken

- Een volume meldt in het eventlog bestandssysteemfouten of staat als "dirty".
- Na een onverwachte uitschakeling of schijfprobleem.
- Bestanden zijn onleesbaar of mappen verdwijnen.

## Commando's

Alleen lezen: een controle zonder herstel.

```cmd safe
chkdsk D:
```

Online scan van een NTFS-volume.

```powershell safe
Repair-Volume -DriveLetter D -Scan
```

Gericht herstel van gevonden fouten tijdens een korte onderbreking.

```powershell change admin
Repair-Volume -DriveLetter D -SpotFix
```

Volledig offline herstel (volume wordt ontkoppeld; bij een systeemvolume bij de volgende herstart).

```powershell danger admin
Repair-Volume -DriveLetter D -OfflineScanAndFix
```

```cmd danger admin
chkdsk D: /f
```

Is het volume gemarkeerd als vuil (dirty)?

```cmd safe
fsutil dirty query D:
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-Scan` | Online scan, geen herstel |
| `-SpotFix` | Herstelt gevonden problemen met korte offline tijd |
| `-OfflineScanAndFix` | Volledige offline controle en herstel |
| `/f` | chkdsk herstelt fouten (volume moet vergrendeld kunnen worden) |
| `/r` | Zoekt ook slechte sectoren; duurt lang |

## Voorbeeld

Na een stroomonderbreking staat een datavolume `D:` van 2 TB als vuil. Voer eerst `Repair-Volume -DriveLetter D -Scan` uit, plan een onderhoudsvenster en voer dan `-SpotFix` uit.

## Verwachte uitvoer

```text output
NoErrorsFound
```

Een gevonden probleem wordt gemeld met een andere status in de uitvoer van `Repair-Volume`.

## Veelvoorkomende fouten

- chkdsk wil het volume niet vergrendelen: een proces gebruikt het volume; plan de controle bij herstart.
- Zeer lange duur op grote volumes met veel bestanden: plan voldoende tijd.
- Herhaalde fouten: het probleem zit waarschijnlijk in de schijf of het storage-subsysteem; controleer hardware en de eventlog.

## Controle achteraf

1. Draai de scan opnieuw: geen fouten meer.
2. Controleer de eventlog (Application, bron Chkdsk of Wininit).
3. Controleer de integriteit van belangrijke bestanden en de laatste back-up.

## Waarschuwingen

> [!GEVAAR] Herstel met `/f` of `-OfflineScanAndFix` kan beschadigde bestanden verwijderen of naar `found.000` verplaatsen. Maak eerst een back-up of snapshot.

> [!WAARSCHUWING] Een falende schijf verslechtert onder `/r`. Kopieer eerst belangrijke gegevens weg.

---
id: windows-server-storage-migration-service-concept
title: Storage Migration Service: fileserver migreren naar een nieuwe server (concept)
category: windows-server
subcategory: Migratie
description: Concept en fasen van Storage Migration Service (inventaris, overdracht, cutover) voor het migreren van fileservers naar Windows Server, met aandachtspunten en controles.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Storage Migration Service, Windows Admin Center, SMB]
tags: [storage migration service, sms, fileserver migratie, cutover, inventaris, transfer, orchestrator, windows admin center, migratie, oude fileserver vervangen, smb shares overzetten]
wp: [B1-K2-W1, P2-K1-W1]
related: [server-migratie-checklist, windows-admin-center-concept, fileserver-agdlp-smbshare, windows-server-in-place-upgrade-vs-migratie]
rights: Beheerder op bron- en doelserver en de orchestrator
status: unverified
errorcodes: []
source: Microsoft Learn - Storage Migration Service overview | https://learn.microsoft.com/en-us/windows-server/storage/storage-migration-service/overview | unverified | niet live gecontroleerd
---
## Doel

Storage Migration Service (SMS) helpt bij het migreren van bestanden, shares en beveiligingsinstellingen van een bestaande fileserver naar een nieuwe server, zonder alles met de hand te kopieren. De service wordt beheerd via Windows Admin Center.

## Wanneer gebruiken

- Een oude fileserver wordt vervangen door een nieuwe Windows Server.
- Je wilt dat de nieuwe server na de overstap dezelfde naam en hetzelfde IP-adres krijgt, zodat gebruikers niets merken.

## Fasen

| Fase | Wat gebeurt er |
| --- | --- |
| 1. Inventaris | De orchestrator scant de bronserver: shares, bestanden, rechten, instellingen |
| 2. Overdracht | Gegevens worden naar de doelserver gekopieerd; herhaalbaar (delta) voor de cutover |
| 3. Cutover | Identiteit (naam, IP) van de bron gaat naar het doel; de bron krijgt een nieuwe naam |

## Voorbereiding

1. Kies een orchestrator-server (Windows Server 2019 of nieuwer) met de service geinstalleerd, en gebruik Windows Admin Center met de SMS-extensie.
2. Zorg voor een account met beheerrechten op bron en doel.
3. Zorg dat firewall en rechten toegang tot bron en doel toestaan.
4. Maak een volledige back-up van de bron.

Installatie van de onderdelen (namen niet live gecontroleerd).

```powershell change admin
Install-WindowsFeature -Name SMS, SMS-Proxy -IncludeManagementTools
```

> [!VERIFIEER] Controleer in de eigen omgeving met `Get-WindowsFeature *SMS*` of de namen kloppen en welke rol-service op welke server nodig is.

## Voorbeeld

Oude server `FS-OLD` (Windows Server 2012 R2) wordt vervangen door `FS-NEW` (Windows Server 2022). Fase 1 en 2 doe je overdag (belasting op de bron). Plan de cutover buiten kantooruren: na de laatste delta-overdracht neemt `FS-NEW` de naam `FS-OLD` en het IP-adres over.

## Veelvoorkomende fouten

- Rechten ontbreken op bron of doel: de inventaris faalt of is onvolledig.
- Bestanden in gebruik: de overdracht slaat ze over; draai een extra overdracht.
- Gebruikers werken tijdens de cutover door: sluit sessies en communiceer het onderhoudsvenster.
- DNS en SPN's komen niet meteen goed: controleer na de cutover de naamresolutie en Kerberos.

## Controle achteraf

1. Vergelijk het aantal shares en de totale grootte van bron en doel.
2. Test met een gebruikersaccount de toegang en rechten op de nieuwe server.
3. Controleer DNS, back-up en monitoring voor de nieuwe server.
4. Bewaar de oude server een afgesproken periode, uitgeschakeld, als terugvaloptie.

## Waarschuwingen

> [!WAARSCHUWING] De cutover wijzigt naam en netwerkidentiteit van de bronserver. Test eerst in een testomgeving en zorg voor een back-up en een terugvalplan.

---
id: windows-server-in-place-upgrade-vs-migratie
title: In-place upgrade of migratie naar een nieuwe Windows Server: afwegingen en checklist
category: windows-server
subcategory: Migratie
description: Wanneer kies je een in-place upgrade en wanneer een migratie naar een schone server; checklist voor voorbereiding, controle van de huidige staat en terugvalplan.
kind: reference
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Windows Server, Setup, PowerShell]
tags: [in-place upgrade, migratie, side-by-side, windows server upgrade, setup.exe, schone installatie, clean install, upgradepad, terugval, rollback, end of support, server vervangen]
wp: [B1-K2-W1, P2-K1-W1]
related: [server-migratie-checklist, windows-server-storage-migration-service-concept, windows-server-backup-wbadmin, windows-server-rollen-installeren, windows-server-patchprocedure-checklist]
rights: Lokale administrator
status: unverified
errorcodes: []
source: Microsoft Learn - Upgrade Windows Server | https://learn.microsoft.com/en-us/windows-server/get-started/upgrade-overview | unverified | niet live gecontroleerd
---
## Doel

Je hebt een server die verouderd of out-of-support raakt. Dit artikel helpt kiezen tussen **in-place upgrade** (zelfde server, nieuw besturingssysteem) en **migratie** (nieuwe server, rollen en gegevens overzetten).

## Vergelijking

| Aspect | In-place upgrade | Migratie naar nieuwe server |
| --- | --- | --- |
| Tijd en effort | Snel, een server | Meer werk, meerdere stappen |
| Risico | Bij mislukking herstel uit back-up of snapshot | Oude server blijft intact als terugval |
| Schone staat | Oude instellingen en rommel blijven | Schone installatie |
| Hardware | Moet de nieuwe versie ondersteunen | Nieuwe hardware of VM mogelijk |
| Geschikt voor | Eenvoudige, goed onderhouden servers | Domeincontrollers, complexe rollen, oude versies |

> [!VERIFIEER] De ondersteunde upgradepaden (welke versie naar welke) wisselen per release. Controleer ze in de officiele Microsoft-documentatie voordat je plant; dit artikel noemt bewust geen vaste matrix.

## Voorbereiding

Huidige staat vastleggen (alleen lezen).

```powershell safe
Get-ComputerInfo -Property OsName, OsVersion, OsBuildNumber, CsName
Get-WindowsFeature | Where-Object Installed | Select-Object Name, DisplayName
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5
Get-Volume | Select-Object DriveLetter, FileSystemLabel, SizeRemaining, Size
```

Checklist:

1. Volledige back-up en bij een VM een snapshot (verwijder die kort na afloop).
2. Controleer applicatie- en agentcompatibiliteit (back-up, antivirus, monitoring).
3. Zorg voor voldoende vrije ruimte op het systeemvolume.
4. Verwijder of update onderdelen die de upgrade blokkeren.
5. Informeer gebruikers en plan een onderhoudsvenster.
6. Maak een lijst van geplande taken, services en niet-standaard instellingen.

## Uitvoering

Bij een in-place upgrade start je `setup.exe` van de installatiemedia op de draaiende server en kies je de optie om bestanden en instellingen te behouden. Bij een migratie installeer je de nieuwe server, voeg je rollen toe en breng je gegevens over; zie het artikel over servermigratie.

```cmd change admin
D:\setup.exe
```

## Veelvoorkomende fouten

- Setup meldt een blokkerende toepassing: verwijder of update die.
- Te weinig vrije ruimte.
- Een domeincontroller upgraden zonder te controleren of AD-replicatie gezond is.
- Geen terugvalplan: na een mislukte upgrade blijft de server onbruikbaar.

## Controle achteraf

1. `Get-ComputerInfo` toont de nieuwe versie.
2. Controleer rollen, services en geplande taken.
3. Voer een back-up en een test van de toepassing uit.
4. Installeer openstaande updates.

## Waarschuwingen

> [!WAARSCHUWING] Test een in-place upgrade altijd eerst op een kopie van de server. Bij domeincontrollers geeft migratie (nieuwe DC toevoegen, oude demoten) vaak de schoonste uitkomst.

---
id: windows-server-features-on-demand-capabilities
title: Features on Demand en Windows Capabilities beheren (Get-WindowsCapability) en rolonderdelen verwijderen
category: windows-server
subcategory: Beheer
description: Optionele Windows-onderdelen (capabilities, Features on Demand) bekijken, toevoegen en verwijderen met Get-WindowsCapability en Add-WindowsCapability, en rolonderdelen definitief verwijderen met Uninstall-WindowsFeature -Remove.
kind: command
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [PowerShell, DISM, Windows Server, Features on Demand]
tags: [features on demand, fod, windows capability, Get-WindowsCapability, Add-WindowsCapability, Remove-WindowsCapability, Uninstall-WindowsFeature, remove, payload, source, openssh, rsat, dism, optionele onderdelen, side-by-side store]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-rollen-installeren, rsat-installeren-windows-server, windows-server-core-sconfig, sfc-dism-systeembestanden-herstellen]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - Features on Demand | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/features-on-demand-v2--capabilities | unverified | niet live gecontroleerd
---
## Doel

Naast rollen en onderdelen (`Install-WindowsFeature`) heeft Windows **capabilities** (Features on Demand): optionele onderdelen zoals OpenSSH en RSAT-tools die bij Windows Update of een bronlocatie worden opgehaald. Dit artikel laat zien hoe je ze beheert en hoe je ruimte terugwint door de bestanden van een rolonderdeel te verwijderen.

## Wanneer gebruiken

- Je wilt een optioneel onderdeel installeren dat niet als rol voorkomt.
- Installatie van een onderdeel faalt omdat de bronbestanden ontbreken.
- Je wilt een gestandaardiseerde, kleinere installatie door ongebruikte onderdelen echt te verwijderen.

## Commando's

Beschikbare en geinstalleerde capabilities bekijken (alleen lezen).

```powershell safe
Get-WindowsCapability -Online | Select-Object Name, State
Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH*'
```

Capability toevoegen.

```powershell change admin
Add-WindowsCapability -Online -Name "OpenSSH.Server~~~~0.0.1.0"
```

Capability verwijderen.

```powershell change admin
Remove-WindowsCapability -Online -Name "OpenSSH.Server~~~~0.0.1.0"
```

Rollen en onderdelen: status bekijken en bestanden volledig verwijderen (payload).

```powershell safe
Get-WindowsFeature | Where-Object { $_.InstallState -ne 'Installed' } | Select-Object Name, InstallState
```

```powershell change admin
Uninstall-WindowsFeature -Name Web-Server -Remove
```

Onderdeel installeren met een bronlocatie als de bestanden ontbreken.

```powershell change admin
Install-WindowsFeature -Name NET-Framework-Core -Source D:\sources\sxs
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-Online` | Werkt op het draaiende systeem |
| `-Name` | Naam van de capability, inclusief versiesuffix |
| `-Remove` | Verwijdert ook de bestanden (payload) van het onderdeel |
| `-Source` | Map met de bronbestanden (bijvoorbeeld `sources\sxs` op de installatiemedia) |

## Voorbeeld

Je wilt OpenSSH-server op een Windows-server inschakelen. Zoek de naam met `Get-WindowsCapability`, installeer en start daarna de service.

```powershell change admin
Add-WindowsCapability -Online -Name "OpenSSH.Server~~~~0.0.1.0"
Set-Service -Name sshd -StartupType Automatic
Start-Service -Name sshd
```

## Verwachte uitvoer

```text output
Name                       State
----                       -----
OpenSSH.Server~~~~0.0.1.0  Installed
```

## Veelvoorkomende fouten

- Installatie faalt met een bronfout: de server haalt niets op bij Windows Update; geef een `-Source` of corrigeer de updateroute (WSUS).
- Capability-naam niet gevonden: de naam bevat een suffix `~~~~0.0.1.0`; kopieer de naam uit `Get-WindowsCapability`.
- Na `-Remove` is een herinstallatie alleen met bronmedia mogelijk.

## Controle achteraf

1. `Get-WindowsCapability -Online -Name <naam>` toont de nieuwe status.
2. Controleer de service en eventuele firewallregel voor het onderdeel.

## Waarschuwingen

> [!WAARSCHUWING] Open geen extra beheerpoorten (zoals SSH) zonder firewallregels, authenticatiebeleid en logging.

> [!INFO] Capability-namen en beschikbaarheid verschillen per Windows Server-versie en kunnen wijzigen.

---
id: windows-server-bitlocker-datavolumes-autounlock
title: BitLocker op Windows Server: datavolumes, auto-unlock en herstelsleutels
category: windows-server
subcategory: Beveiliging
description: BitLocker installeren en gebruiken op een Windows Server voor datavolumes, met herstelwachtwoord, automatisch ontgrendelen en bewaren van de herstelsleutel in Active Directory.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [BitLocker, PowerShell, Active Directory, TPM]
tags: [bitlocker, windows server, datavolume, auto-unlock, Enable-BitLocker, Get-BitLockerVolume, Backup-BitLockerKeyProtector, recovery password, herstelwachtwoord, tpm, versleuteling, encryption at rest, Enable-BitLockerAutoUnlock]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-bitlocker-schijfversleuteling, bitlocker-script-herstelsleutel-ad-backup, windows-bitlocker-herstelprompt, windows-server-disk-initialiseren-powershell]
rights: Lokale administrator; Domain Admin voor AD-instellingen
status: general
errorcodes: []
source: Microsoft Learn - BitLocker overview | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/ | unverified | niet live gecontroleerd
---
## Doel

BitLocker versleutelt volumes zodat gegevens onleesbaar zijn als een schijf of VM-bestand wordt gestolen of gekopieerd. Op Windows Server is BitLocker een optionele feature en wordt hij vooral gebruikt voor datavolumes en voor fysieke servers.

## Wanneer gebruiken

- Een fysieke server buiten een beveiligde ruimte of een branch office-server.
- Een datavolume met gevoelige gegevens moet versleuteld zijn.
- Compliance-eisen voor encryption at rest.

## Commando's

Feature installeren (herstart is nodig).

```powershell change admin
Install-WindowsFeature -Name BitLocker -IncludeAllSubFeature -IncludeManagementTools -Restart
```

Status van alle volumes (alleen lezen).

```powershell safe
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, EncryptionPercentage, ProtectionStatus, KeyProtector
```

Een datavolume versleutelen met een herstelwachtwoord.

```powershell change admin
Enable-BitLocker -MountPoint "D:" -RecoveryPasswordProtector -EncryptionMethod XtsAes256
```

Automatisch ontgrendelen koppelen aan het besturingssysteemvolume (zodat het datavolume na een herstart vanzelf opent).

```powershell change admin
Enable-BitLockerAutoUnlock -MountPoint "D:"
```

Herstelsleutel naar Active Directory laten schrijven (de GPO voor AD-back-up van BitLocker moet staan).

```powershell change admin
$kp = (Get-BitLockerVolume -MountPoint "D:").KeyProtector | Where-Object KeyProtectorType -eq 'RecoveryPassword'
Backup-BitLockerKeyProtector -MountPoint "D:" -KeyProtectorId $kp.KeyProtectorId
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-MountPoint` | Volume, bijvoorbeeld `D:` |
| `-RecoveryPasswordProtector` | Voegt een numeriek herstelwachtwoord toe |
| `-EncryptionMethod` | Bijvoorbeeld `XtsAes256` |
| `-Restart` (feature) | Herstart na installatie |

## Voorbeeld

Datavolume `D:` van `FS01` wordt versleuteld. Na afloop zijn `VolumeStatus` en `ProtectionStatus` gecontroleerd en staat de herstelsleutel in AD en in de beheerkluis.

## Verwachte uitvoer

```text output
MountPoint VolumeStatus   EncryptionPercentage ProtectionStatus
---------- ------------   -------------------- ----------------
D:         FullyEncrypted 100                   On
```

## Veelvoorkomende fouten

- Systeemvolume zonder TPM: een beleid "extra verificatie bij opstarten zonder compatibele TPM" is nodig, anders weigert BitLocker.
- Herstelsleutel nergens opgeslagen: bij een probleem is het volume onbereikbaar.
- Datavolume vraagt na herstart om ontgrendelen: auto-unlock niet ingesteld of OS-volume niet versleuteld.
- Versleutelen van een cluster-schijf of CSV vergt andere stappen; test eerst.

## Controle achteraf

1. `Get-BitLockerVolume` toont `FullyEncrypted` en `ProtectionStatus` aan.
2. Controleer dat de herstelsleutel terug te vinden is (AD of kluis) voordat je het systeem in productie neemt.
3. Test een herstart in een onderhoudsvenster.

## Waarschuwingen

> [!GEVAAR] Zonder herstelsleutel zijn versleutelde gegevens niet te herstellen. Bewaar de sleutel op een tweede plek, los van de server.

> [!WAARSCHUWING] Versleuteling kost enige CPU en I/O; plan de eerste versleuteling buiten piekuren.

---
id: windows-server-nlb-concept-beperkingen
title: Network Load Balancing (NLB) op Windows Server: concept en beperkingen
category: windows-server
subcategory: Beschikbaarheid
description: Hoe Network Load Balancing verkeer over meerdere Windows-servers verdeelt, welke modi bestaan, wat NLB niet doet en wanneer een andere oplossing beter past.
kind: concept
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [NLB, PowerShell, Windows Server, Netwerk]
tags: [nlb, network load balancing, lastverdeling, load balancer, unicast, multicast, cluster ip, poortregels, port rules, drain, NetworkLoadBalancingClusters, hoge beschikbaarheid, vip]
wp: [B1-K2-W1, P2-K1-W1]
related: [failover-clustering-concept-quorum, windows-server-clusternode-drain-onderhoud, windows-server-rollen-installeren, iis-website-installeren-beheren]
rights: Lokale administrator op elke node
status: unverified
errorcodes: []
source: Microsoft Learn - Network Load Balancing | https://learn.microsoft.com/en-us/windows-server/networking/technologies/network-load-balancing | unverified | niet live gecontroleerd
---
## Doel

Met NLB delen meerdere servers een virtueel IP-adres. Binnenkomende verbindingen worden over de nodes verdeeld op basis van poortregels en een algoritme. NLB is geschikt voor stateless diensten zoals webservers.

## Wanneer gebruiken

- Meerdere identieke webservers achter een virtueel IP-adres.
- Je hebt geen hardware- of softwarematige load balancer beschikbaar.

> [!LET OP] NLB controleert alleen of de node meedoet, niet of de toepassing werkt. Een draaiende node met een kapotte website blijft verkeer ontvangen. Veel organisaties kiezen daarom een load balancer met applicatie-health checks.

## Concept

| Onderdeel | Uitleg |
| --- | --- |
| Cluster-IP (VIP) | Gedeeld adres waar clients naartoe gaan |
| Unicast / multicast | Hoe het MAC-adres wordt gedeeld; heeft gevolgen voor netwerkapparatuur en voor communicatie tussen nodes |
| Port rules | Welke poorten verdeeld worden en met welke affiniteit |
| Affinity | Houdt een client op dezelfde node (sessies) |
| Drain | Bestaande verbindingen afronden voor onderhoud |

## Commando's

Installeren en bekijken.

```powershell change admin
Install-WindowsFeature -Name NLB -IncludeManagementTools
```

```powershell safe
Get-NlbCluster
Get-NlbClusterNode
```

Cluster aanmaken (waarden zijn voorbeeld; kies unicast of multicast bewust).

```powershell change admin
New-NlbCluster -InterfaceName "Ethernet" -ClusterName "WEB-NLB" -ClusterPrimaryIP 192.168.10.50 -OperationMode Multicast
```

> [!VERIFIEER] Controleer parameters en gedrag van de NLB-cmdlets met `Get-Help New-NlbCluster -Full` voordat je in productie werkt; hier niet live gecontroleerd.

## Voorbeeld

`WEB01` en `WEB02` krijgen cluster-IP `192.168.10.50` met DNS-naam `www.contoso.local`. Voor onderhoud zet je `WEB01` in drain-modus, wacht je tot verbindingen zijn afgerond en patch je de node.

## Veelvoorkomende fouten

- Unicast-modus zonder tweede netwerkkaart: nodes kunnen elkaar niet bereiken.
- Switches en routers overstromen met verkeer, of de ARP voor het VIP werkt niet: multicast of unicast past niet bij de netwerkapparatuur.
- Een Hyper-V- of VMware-omgeving vergt extra instellingen voor MAC-adressen.
- Sessies gaan verloren omdat de affiniteit niet bij de toepassing past.

## Controle achteraf

1. Alle nodes tonen de status Converged in het NLB-beheer.
2. Test verbindingen vanaf meerdere clients en controleer de verdeling.
3. Simuleer een node-uitval.

## Waarschuwingen

> [!WAARSCHUWING] Combineer NLB niet met Failover Clustering op dezelfde nodes. Kies een van beide.

---
id: windows-server-rd-gateway-concept-inrichten
title: Remote Desktop Gateway: concept, beleid (CAP/RAP) en controle
category: windows-server
subcategory: Remote Desktop Services
description: Hoe een Remote Desktop Gateway externe RDP-verbindingen via HTTPS naar interne servers brengt, met CAP, RAP, certificaat en controles bij problemen.
kind: concept
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [RD Gateway, RDS, HTTPS, Windows Server]
tags: [rd gateway, remote desktop gateway, rdg, cap, rap, connection authorization policy, resource authorization policy, tsgateway, rdp over https, 443, certificaat, externe toegang, RDS-Gateway]
wp: [B1-K2-W1, B1-K2-W2]
related: [rds-rollen-licenties-concept, remote-desktop-inschakelen-gebruiken, windows-rdp-nla-verbinding, windows-server-rds-sessies-beheren]
rights: Lokale administrator op de gateway
status: unverified
errorcodes: []
source: Microsoft Learn - Remote Desktop Services | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/welcome-to-rds | unverified | niet live gecontroleerd
---
## Doel

Een RD Gateway laat externe gebruikers via HTTPS (TCP 443) verbinden met interne RDP-hosts, zonder dat poort 3389 aan internet wordt blootgesteld. De gateway controleert wie mag verbinden en met welke doelen.

## Wanneer gebruiken

- Medewerkers of leveranciers moeten van buiten naar interne servers via RDP.
- Je wilt RDP niet direct publiceren.

## Concept

| Onderdeel | Uitleg |
| --- | --- |
| CAP (Connection Authorization Policy) | Wie mag via de gateway verbinden (gebruikersgroepen, eventueel extra eisen) |
| RAP (Resource Authorization Policy) | Met welke interne computers mag die groep verbinden |
| Certificaat | Moet de publieke naam van de gateway dekken en vertrouwd zijn door clients |
| Poort | TCP 443 (en eventueel UDP voor transport) naar de gateway |

## Commando's

Rol installeren.

```powershell change admin
Install-WindowsFeature -Name RDS-Gateway -IncludeManagementTools
```

Servicestatus en luisterpoort controleren (alleen lezen).

```powershell safe
Get-Service -Name TSGateway | Select-Object Name, Status, StartType
Get-NetTCPConnection -LocalPort 443 -State Listen
```

CAP en RAP stel je normaal in met de RD Gateway Manager-console.

## Voorbeeld

Gateway `rdg.contoso.com` heeft een publiek certificaat. CAP `Extern-ICT` laat de groep `GG_Extern_ICT` toe. RAP `ICT-servers` staat verbindingen met de computergroep `GG_Servers_ICT` toe. Een gebruiker kiest in mstsc bij Geavanceerd, Verbinden vanaf waar dan ook, de gateway.

## Veelvoorkomende fouten

- Certificaatwaarschuwing: de naam komt niet overeen met de gebruikte hostnaam of de keten wordt niet vertrouwd.
- Verbinding geweigerd: gebruiker valt buiten de CAP of het doel buiten de RAP.
- Poort 443 conflict met een andere webservice op dezelfde server.
- Geen netwerkpad van de gateway naar de interne host op TCP 3389.

## Controle achteraf

1. Test vanaf een extern netwerk met een testgebruiker.
2. Controleer het logboek van de gateway op geweigerde verbindingen.
3. Controleer dat 3389 niet extern bereikbaar is.

## Waarschuwingen

> [!WAARSCHUWING] Combineer een RD Gateway met meerfactorauthenticatie of een vergelijkbare maatregel; een gateway zonder extra verificatie verplaatst alleen het aanvalsoppervlak.

---
id: windows-server-remoteapp-sessiehost-collectie
title: RDS-sessiehost, collectie en RemoteApp: concept en inrichting
category: windows-server
subcategory: Remote Desktop Services
description: Hoe een sessiecollectie en RemoteApp-programma's op een RDS-sessiehost worden opgezet, met de RDS-cmdlets, en waarop je let bij licenties en profielen.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [RDS, RemoteApp, PowerShell, Windows Server]
tags: [remoteapp, sessiehost, session host, collectie, session collection, rd connection broker, New-RDSessionCollection, New-RDRemoteApp, Get-RDRemoteApp, rdweb, applicaties publiceren, published apps]
wp: [B1-K2-W1, B1-K2-W2]
related: [rds-rollen-licenties-concept, windows-server-rd-gateway-concept-inrichten, windows-server-rds-sessies-beheren, folder-redirection-roaming-profiles-concept]
rights: Beheerder van de RDS-implementatie
status: unverified
errorcodes: []
source: Microsoft Learn - RDS cmdlets | https://learn.microsoft.com/en-us/powershell/module/remotedesktop/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Met een RDS-sessiehost laat je meerdere gebruikers tegelijk een sessie op dezelfde server draaien. Met **RemoteApp** publiceer je een enkel programma zodat het als een lokale app op de client verschijnt, in plaats van een volledig bureaublad.

## Wanneer gebruiken

- Een bedrijfsapplicatie moet centraal draaien maar via een klein venster bereikbaar zijn.
- Je wilt programma's publiceren zonder volledig bureaublad.

## Commando's

Bestaande collecties en apps bekijken (alleen lezen).

```powershell safe
Get-RDSessionCollection -ConnectionBroker "rdcb01.contoso.local"
Get-RDRemoteApp -ConnectionBroker "rdcb01.contoso.local" -CollectionName "Boekhouding"
```

Collectie aanmaken en een RemoteApp publiceren.

```powershell change admin
New-RDSessionCollection -CollectionName "Boekhouding" -SessionHost "rdsh01.contoso.local" -ConnectionBroker "rdcb01.contoso.local"
New-RDRemoteApp -CollectionName "Boekhouding" -DisplayName "Boekhouding" -FilePath "C:\Program Files\Boekhouding\app.exe" -ConnectionBroker "rdcb01.contoso.local"
```

> [!VERIFIEER] Controleer de parameters van de RDS-cmdlets met `Get-Help New-RDSessionCollection -Full` en `Get-Help New-RDRemoteApp -Full`; dit is niet live gecontroleerd.

## Voorbeeld

Collectie `Boekhouding` op `rdsh01` publiceert de gelijknamige app. De gebruiker opent die via RD Web Access of een gekoppelde feed; de rechten bepaal je op de collectie.

## Veelvoorkomende fouten

- Gebruikers kunnen niet verbinden: de RD-licentieserver en licentiemodus (per gebruiker of per apparaat) zijn niet ingesteld.
- Programma start niet: het pad staat anders op de sessiehost dan bij het aanmaken van de RemoteApp.
- Profielen worden te groot: gebruik gebruikersprofielschijven of folder redirection.
- Updates van de app op de sessiehost vergen gedrag voor open sessies: plan drain-modus.

## Controle achteraf

1. Test een RemoteApp met een gewone gebruiker, niet alleen met een beheerder.
2. Controleer licenties en de sessiehost op belasting.
3. Documenteer collectie, sessiehosts en gebruikersgroepen.

## Waarschuwingen

> [!WAARSCHUWING] Installeer toepassingen op een sessiehost in installatiemodus of volgens de leveranciersinstructies; gewone installatie kan per-gebruiker-instellingen verkeerd plaatsen.

---
id: windows-server-rds-sessies-beheren
title: RDS- en RDP-sessies op een server beheren: quser, logoff en drain-modus
category: windows-server
subcategory: Remote Desktop Services
description: Gebruikerssessies op een Windows-server bekijken en afsluiten met quser, query session en logoff, en een server in drain-modus zetten voor onderhoud.
kind: command
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [RDS, quser, logoff, CMD, PowerShell]
tags: [quser, query session, logoff, tsdiscon, change logon, drain, drainuntilrestart, disconnected sessie, sessies, rdp sessie, admin sessie, mstsc /admin, bericht sturen, msg]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-rd-gateway-concept-inrichten, windows-server-remoteapp-sessiehost-collectie, windows-rdp-nla-verbinding, rds-rollen-licenties-concept]
rights: Lokale administrator op de server
status: general
errorcodes: []
source: Microsoft Learn - quser | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/quser | unverified | niet live gecontroleerd
---
## Doel

Wie is er ingelogd op een server, welke sessies zijn losgekoppeld en hoe zet je ze netjes af? Dit is nuttig bij onderhoud, bij een vastgelopen sessie of bij het bereiken van het maximale aantal gelijktijdige verbindingen.

## Wanneer gebruiken

- Voor een herstart wil je weten of iemand is ingelogd.
- Een sessie is vastgelopen of blijft in de status Disc.
- Je hebt geen beheerverbinding meer omdat het maximum aan sessies is bereikt.

## Commando's

Sessies op deze of een andere server bekijken (alleen lezen).

```cmd safe
quser
quser /server:RDSH01
query session /server:RDSH01
```

Een bericht naar alle sessies sturen.

```cmd change admin
msg * /server:RDSH01 "De server wordt om 22:00 herstart voor onderhoud. Sla uw werk op."
```

Een sessie afmelden op ID (de gebruiker verliest niet-opgeslagen werk).

```cmd danger admin
logoff 3 /server:RDSH01
```

Een sessie alleen loskoppelen (werk blijft draaien).

```cmd change admin
tsdiscon 3 /server:RDSH01
```

Nieuwe aanmeldingen blokkeren voor onderhoud.

```cmd change admin
change logon /disable
change logon /drain
change logon /enable
```

## Parameters

| Opdracht | Betekenis |
| --- | --- |
| `quser /server:` | Toont gebruikers, sessie-ID, status en inlogtijd |
| `logoff <id> /server:` | Meldt de sessie af |
| `change logon /drain` | Weigert nieuwe sessies; bestaande sessies mogen doorwerken |
| `change logon /disable` | Weigert nieuwe aanmeldingen |
| `change logon /enable` | Staat aanmeldingen weer toe |

Een beheerverbinding op de administratieve sessie maak je met `mstsc /v:rdsh01 /admin`.

## Voorbeeld

Voor een patchronde op `RDSH01`: zet drain aan met `change logon /drain`, stuur een bericht, wacht tot `quser` weinig sessies toont, meld achterblijvers af en herstart de server. Zet na afloop `change logon /enable`.

## Verwachte uitvoer

```text output
 USERNAME     SESSIONNAME   ID  STATE   IDLE TIME  LOGON TIME
 jdevries     rdp-tcp#12     3  Active          .  1-12-2026 08:15
 mpeters                     5  Disc         2:10  30-11-2026 16:40
```

## Veelvoorkomende fouten

- `quser` op afstand: "Toegang geweigerd" of RPC-fout; controleer rechten en firewall.
- Verkeerd ID afgemeld: controleer gebruikersnaam en ID twee keer.
- Server blijft drain-modus houden na onderhoud: vergeten `change logon /enable`.

## Controle achteraf

1. `quser` toont de verwachte sessies.
2. `change logon /query` toont de huidige modus.

```cmd safe
change logon /query
```

## Waarschuwingen

> [!WAARSCHUWING] `logoff` sluit programma's af zonder opslagprompt. Waarschuw gebruikers en geef een redelijke termijn.

---
id: windows-server-patchniveau-inventaris-meerdere-servers
title: Patchniveau van meerdere servers inventariseren met PowerShell
category: windows-server
subcategory: Onderhoud
description: Het buildnummer, de laatste hotfixes en de herstartstatus van meerdere Windows-servers in een keer ophalen en als CSV-rapport opslaan, met uitleg over de beperkingen van Get-HotFix.
kind: script
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [PowerShell, Get-HotFix, WinRM, Invoke-Command]
tags: [get-hotfix, patchniveau, patch inventaris, ubr, buildnummer, kb, invoke-command, csv rapport, pending reboot, patch compliance, servers vergelijken, windows update status]
wp: [B1-K2-W2, B1-K3-W1]
related: [windows-update-hotfix-wusa, patchmanagement-procedure, powershell-remoting-invoke-command, winrm-enable-psremoting-troubleshooting, windows-server-patchprocedure-checklist]
rights: Beheerrechten op de doelservers met PowerShell Remoting ingeschakeld
status: general
errorcodes: []
source: Microsoft Learn - Get-HotFix | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-hotfix | unverified | niet live gecontroleerd
---
## Doel

Na een patchronde wil je weten welke servers op welk niveau zitten en welke nog achterlopen. Dit artikel laat zien hoe je dat met PowerShell Remoting inventariseert en wat `Get-HotFix` wel en niet laat zien.

## Wanneer gebruiken

- Controle na een patchronde: welke servers missen de nieuwste update?
- Audit of rapportage voor beveiligingsbeleid.
- Voorbereiding op onderhoud: welke servers moeten nog herstarten?

> [!LET OP] `Get-HotFix` toont alleen updates die via de component-gebaseerde servicing zijn geinstalleerd. Niet alle updates (bijvoorbeeld sommige .NET- of Defender-updates) staan erin. Gebruik daarnaast het buildnummer (UBR) als betrouwbare maat voor het cumulatieve updateniveau.

## Commando's

Eén server (alleen lezen).

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
```

Is een specifieke update geinstalleerd?

```powershell safe
Get-HotFix -Id KB5034129 -ErrorAction SilentlyContinue
```

Buildnummer inclusief UBR (revisienummer) lezen.

```powershell safe
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
"{0}.{1}" -f $cv.CurrentBuild, $cv.UBR
```

Meerdere servers tegelijk en opslaan als CSV.

```powershell safe
$servers = 'FS01','APP01','DC01'
Invoke-Command -ComputerName $servers -ScriptBlock {
    $cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
    [pscustomobject]@{
        Build       = "{0}.{1}" -f $cv.CurrentBuild, $cv.UBR
        LastHotFix  = (Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1).HotFixID
        LastInstall = (Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 1).InstalledOn
        RebootKey   = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'
    }
} | Select-Object PSComputerName, Build, LastHotFix, LastInstall, RebootKey |
  Export-Csv -Path C:\Temp\patchniveau.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-ComputerName` | Lijst servers; elke server moet WinRM toestaan |
| `UBR` | Update Build Revision: wijzigt bij elke cumulatieve update |
| `RebootRequired` | Registersleutel die een openstaande herstart voor Windows Update aangeeft |

## Voorbeeld

Je vergelijkt de kolom `Build` tussen servers van dezelfde versie: afwijkende UBR-waarden zijn servers die achterlopen.

## Verwachte uitvoer

```text output
PSComputerName Build       LastHotFix LastInstall         RebootKey
-------------- -----       ---------- -----------         ---------
FS01           20348.2159  KB5034129  10-1-2026 00:00:00  False
APP01          20348.2113  KB5033118  12-12-2025 00:00:00 True
```

Dit zijn voorbeeldwaarden.

## Veelvoorkomende fouten

- "WinRM cannot process the request": PowerShell Remoting staat niet aan of de firewall blokkeert TCP 5985.
- Lege `InstalledOn`: sommige updates leveren geen datum.
- Een server staat in de lijst als achterlopend maar wacht enkel op herstart.
- Rapportage van niet-bereikbare servers ontbreekt: voeg foutafhandeling toe en vermeld ze apart.

## Controle achteraf

1. Controleer het CSV-bestand op ontbrekende servers.
2. Vergelijk de UBR met de officiele releasehistorie voor jouw Windows Server-versie.
3. Plan herstarts voor servers met `RebootKey` op `True`.

## Waarschuwingen

> [!TIP] Bewaar het rapport per patchronde (met datum in de bestandsnaam) zodat je achteraf kunt aantonen wat wanneer is gepatcht.

---
id: windows-server-sysinternals-suite-gebruik
title: Sysinternals op servers gebruiken: Process Explorer, Autoruns, Process Monitor en meer
category: windows-server
subcategory: Troubleshooting
description: Overzicht van de belangrijkste Sysinternals-hulpmiddelen voor serverbeheer, waar je ze veilig vandaan haalt, voor welke problemen je ze inzet en waarop je let in productie.
kind: reference
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Sysinternals, Process Explorer, Autoruns, Process Monitor, Windows Server]
tags: [sysinternals, process explorer, procexp, autoruns, autorunsc, process monitor, procmon, tcpview, procdump, handle, psexec, sigcheck, live.sysinternals.com, troubleshooting, hoog cpu, bestand in gebruik, opstartitems]
wp: [B1-K2-W2, B1-K3-W1]
related: [taakbeheer-gebruiken-prestaties-diagnose, windows-persistentie-controleren-taken-services-runkeys, sysmon-installatie-events-concept, windows-server-diagnosepad-server-traag]
rights: Lokale administrator voor de meeste functies
status: general
errorcodes: []
source: Microsoft Learn - Sysinternals | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd
---
## Doel

Sysinternals is een verzameling gratis Microsoft-hulpmiddelen voor diagnose van Windows. Op servers geven ze veel meer inzicht dan Taakbeheer: welk proces een bestand vasthoudt, wat er bij het opstarten laadt of wat een proces precies doet.

## Wanneer gebruiken

- Een proces gebruikt veel CPU of geheugen en Taakbeheer toont alleen de naam.
- Een bestand of map kan niet worden verwijderd ("in gebruik").
- Je wilt weten wat zich automatisch start en of dat verdacht is.
- Een toepassing faalt zonder duidelijke foutmelding.

## Hulpmiddelen

| Hulpmiddel | Waarvoor |
| --- | --- |
| Process Explorer | Gedetailleerde procesboom, handles en DLL's, kleuren voor verdachte processen |
| Process Monitor | Live bestands-, register- en netwerkactiviteit van processen vastleggen en filteren |
| Autoruns | Alle automatisch gestarte items (services, taken, runkeys, drivers) |
| TCPView | Open verbindingen en luisterende poorten per proces |
| Handle | Welk proces een bestand of map geopend heeft (opdrachtregel) |
| ProcDump | Een geheugendump van een proces maken, bijvoorbeeld bij piek |
| Sigcheck | Digitale handtekening en hash van bestanden controleren |

## Commando's

Download alleen van de officiele Microsoft-bron en controleer de handtekening. Dat kan zowel via de officiele downloadpagina als via de Sysinternals Live-share.

```cmd safe
\\live.sysinternals.com\tools\procexp.exe
```

Autoruns in de opdrachtregel: alle items als CSV, zonder Microsoft-items. De exacte schakelaars controleer je met `autorunsc.exe /?`.

```cmd safe
autorunsc64.exe -accepteula -a * -c -m > C:\Temp\autoruns.csv
```

Welk proces heeft een map of bestand open?

```cmd safe
handle64.exe -accepteula D:\Shares\Data\rapport.xlsx
```

Een volledige geheugendump maken van een proces met PID 4321 (bevat mogelijk gevoelige gegevens).

```cmd change admin
procdump64.exe -accepteula -ma 4321 C:\Temp\proces.dmp
```

> [!VERIFIEER] Schakelaars verschillen per versie; controleer ze met de Help van het betreffende hulpmiddel voordat je ze in scripts gebruikt.

## Voorbeeld

Een share-bestand kan niet worden verplaatst. Met `handle64.exe` zie je dat `svchost.exe` het vasthoudt (bijvoorbeeld door de Server-service van een open SMB-sessie). Sluit dan de sessie af met `Get-SmbOpenFile | Close-SmbOpenFile` in plaats van het proces te doden.

## Veelvoorkomende fouten

- Een tool zonder verhoogde rechten starten: veel functies tonen dan alleen beperkte informatie.
- Process Monitor laten draaien zonder filter: het logbestand loopt in minuten vol; sla op een schijf met ruimte op en filter op procesnaam.
- Een tool downloaden van een niet-officiele site.
- Een geheugendump van een productieproces zonder te beseffen dat die wachtwoorden en gegevens kan bevatten.

## Controle achteraf

1. Verwijder tools en dumps die je tijdelijk op de server hebt gezet.
2. Beheer dumps als vertrouwelijke gegevens.
3. Noteer je bevindingen in het ticket.

## Waarschuwingen

> [!WAARSCHUWING] Beperk het gebruik van extra tools op productieservers tot wat het beleid toestaat. Neem tools bij voorkeur van een beheerde bron en bewaar ze niet blijvend op de server.

> [!GEVAAR] Een dump van een proces als LSASS bevat inloggegevens. Maak die nooit zonder expliciete reden en behandel zo'n bestand als zeer gevoelig.

---
id: windows-server-jea-rollen-beperkte-beheertaken
title: Just Enough Administration (JEA): beperkte beheertaken delegeren op een server
category: windows-server
subcategory: Beveiliging
description: Met JEA geef je een gebruiker via PowerShell Remoting alleen de beheeropdrachten die nodig zijn, met een rolcapabilitybestand, sessieconfiguratie en controle van wat is toegestaan.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [PowerShell, JEA, PowerShell Remoting, Active Directory]
tags: [jea, just enough administration, role capability, psrc, pssc, New-PSRoleCapabilityFile, New-PSSessionConfigurationFile, Register-PSSessionConfiguration, virtual account, delegatie, least privilege, Get-PSSessionCapability, beperkte sessie]
wp: [B1-K2-W1, B1-K3-W1]
related: [windows-powershell-constrained-language-amsi-logging, winrm-enable-psremoting-troubleshooting, powershell-remoting-invoke-command, ad-delegation-of-control-ou]
rights: Lokale administrator op de doelserver
status: unverified
errorcodes: []
source: Microsoft Learn - Just Enough Administration | https://learn.microsoft.com/en-us/powershell/scripting/learn/remoting/jea/overview | unverified | niet live gecontroleerd
---
## Doel

JEA is een beveiligingsmechanisme dat beheer via PowerShell Remoting beperkt tot een vastgestelde set opdrachten. Gebruikers krijgen geen lokale beheerdersrechten; de sessie draait onder een tijdelijk virtueel account met de benodigde rechten. Het volgt het principe van minimale rechten.

## Wanneer gebruiken

- De helpdesk moet een bepaalde service kunnen herstarten, zonder beheerder te zijn.
- Een applicatiebeheerder mag alleen bepaalde opdrachten op een server uitvoeren.

## Stappen

1. Maak een **rolcapabilitybestand** (`.psrc`) dat beschrijft wat is toegestaan.
2. Maak een **sessieconfiguratiebestand** (`.pssc`) dat koppelt welke groep welke rol krijgt.
3. Registreer de sessieconfiguratie op de server.
4. Test met een gebruiker uit de groep.

## Commando's

Rolcapabilitybestand maken. Het moet later in een map `RoleCapabilities` van een PowerShell-module staan om gevonden te worden.

```powershell change admin
New-PSRoleCapabilityFile -Path C:\JEA\ServiceHerstart.psrc
```

Bewerk het bestand en beperk bijvoorbeeld tot het herstarten van een specifieke service:

```powershell change
VisibleCmdlets = @{ Name = 'Restart-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'Spooler' } }
```

Sessieconfiguratiebestand maken en registreren.

```powershell change admin
New-PSSessionConfigurationFile -Path C:\JEA\Helpdesk.pssc -SessionType RestrictedRemoteServer -RunAsVirtualAccount -RoleDefinitions @{ 'CONTOSO\GG_Helpdesk' = @{ RoleCapabilities = 'ServiceHerstart' } }
Register-PSSessionConfiguration -Name Helpdesk -Path C:\JEA\Helpdesk.pssc -Force
```

Controleren wat een gebruiker mag (alleen lezen).

```powershell safe
Get-PSSessionCapability -ConfigurationName Helpdesk -Username 'CONTOSO\jdevries'
```

Als gebruiker verbinden.

```powershell safe
Enter-PSSession -ComputerName APP01 -ConfigurationName Helpdesk
```

> [!VERIFIEER] Controleer de exacte syntaxis van het psrc-bestand en de modulestructuur met `Get-Help New-PSRoleCapabilityFile -Full` en de Microsoft-documentatie; dit is niet live gecontroleerd.

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-SessionType RestrictedRemoteServer` | Beperkte sessie met alleen een minimale set opdrachten |
| `-RunAsVirtualAccount` | Opdrachten draaien onder een tijdelijk lokaal account |
| `-RoleDefinitions` | Koppeling van een groep aan een rolcapability |
| `VisibleCmdlets` | Toegestane cmdlets, eventueel met parameterbeperking |

## Voorbeeld

De groep `GG_Helpdesk` mag op `APP01` alleen de service `Spooler` herstarten. Een gebruiker die verbindt met `-ConfigurationName Helpdesk` kan niets anders uitvoeren; een poging tot `Get-Process` wordt geweigerd als die cmdlet niet is toegestaan.

## Veelvoorkomende fouten

- Een rol die te veel toestaat (bijvoorbeeld `Invoke-Expression` of `Start-Process`): daarmee kunnen gebruikers de beperking omzeilen.
- De rolnaam in de sessieconfiguratie wordt niet gevonden omdat het psrc-bestand niet in een geldige module staat.
- Gebruiker kan niet verbinden: PowerShell Remoting of de groepsrechten op het endpoint ontbreken.

## Controle achteraf

1. `Get-PSSessionCapability` toont alleen de bedoelde opdrachten.
2. Test een niet-toegestane opdracht: die moet falen.
3. Controleer de logging (transcripts) van JEA-sessies.

## Waarschuwingen

> [!WAARSCHUWING] Een te ruime JEA-rol geeft gebruikers feitelijk beheerrechten. Laat rollen reviewen en sta geen opdrachten toe die willekeurige code uitvoeren.

---
id: windows-server-firewall-rolregels-beheernetwerk
title: Windows Firewall op servers: rolregels beperken tot het beheernetwerk
category: windows-server
subcategory: Beveiliging
description: Firewallregels van serverrollen bekijken, rolgroepen in- of uitschakelen, regels beperken op bronadres met -RemoteAddress, en blokkades loggen.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Windows Firewall, PowerShell, NetSecurity]
tags: [windows firewall, get-netfirewallrule, new-netfirewallrule, set-netfirewallrule, remoteaddress, displaygroup, rdp beperken, beheernetwerk, firewall logging, netfirewallprofile, rolregels, inbound, hardening, 3389]
wp: [B1-K2-W1, B1-K3-W1]
related: [windows-firewall-regels, windows-server-hardening-checklist, winrm-enable-psremoting-troubleshooting, windows-server-rds-sessies-beheren]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - NetSecurity module | https://learn.microsoft.com/en-us/powershell/module/netsecurity/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Bij het installeren van een rol maakt Windows vaak automatisch firewallregels aan. Op een server wil je die regels kennen en beperken tot de netwerken die er daadwerkelijk bij mogen, zoals het beheernetwerk voor RDP en WinRM.

## Wanneer gebruiken

- RDP of WinRM staat open voor het hele netwerk en moet beperkt worden tot een beheersubnet.
- Je moet weten welke regels er voor een rol actief zijn.
- Je wilt geblokkeerd verkeer loggen om een probleem te diagnosticeren.

## Commando's

Profielen en status bekijken (alleen lezen).

```powershell safe
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction
```

Alle ingeschakelde inkomende regels met groep (alleen lezen).

```powershell safe
Get-NetFirewallRule -Direction Inbound -Enabled True | Select-Object DisplayName, DisplayGroup, Profile, Action | Sort-Object DisplayGroup
```

Een rolgroep in- of uitschakelen.

```powershell change admin
Enable-NetFirewallRule -DisplayGroup "Remote Desktop"
Disable-NetFirewallRule -DisplayGroup "Remote Desktop"
```

De bronadressen van een bestaande regel beperken tot het beheernetwerk.

```powershell change admin
Get-NetFirewallRule -DisplayGroup "Remote Desktop" | Set-NetFirewallRule -RemoteAddress 10.10.50.0/24
```

Een nieuwe regel voor een eigen toepassing.

```powershell change admin
New-NetFirewallRule -DisplayName "App01 HTTPS intern" -Direction Inbound -Protocol TCP -LocalPort 8443 -RemoteAddress 10.10.0.0/16 -Action Allow
```

Geblokkeerde pakketten loggen.

```powershell change admin
Set-NetFirewallProfile -Profile Domain -LogBlocked True -LogFileName "%systemroot%\system32\LogFiles\Firewall\pfirewall.log"
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-DisplayGroup` | Naam van de rolgroep zoals in de GUI |
| `-RemoteAddress` | Toegestane bronadressen of subnetten |
| `-LocalPort` | Poort op de server |
| `-LogBlocked` | Logt geblokkeerde verbindingen |

## Voorbeeld

Een server heeft RDP en WinRM open voor het hele bedrijfsnetwerk. Je beperkt beide tot `10.10.50.0/24` (beheernetwerk). Test vooraf vanaf een systeem in dat netwerk en houd een tweede toegangsweg zoals een console van de hypervisor beschikbaar.

## Verwachte uitvoer

```text output
Name    Enabled DefaultInboundAction DefaultOutboundAction
----    ------- -------------------- ---------------------
Domain  True    NotConfigured        NotConfigured
```

## Veelvoorkomende fouten

- Jezelf buitensluiten door de RDP-regel te beperken tot een subnet waar je niet in zit.
- Een regel op het verkeerde profiel: de regel geldt voor Private terwijl de server Domain gebruikt.
- Groepsbeleid overschrijft lokale instellingen: controleer de GPO's.
- Een blokkeerregel (Block) wint van een toestaanregel.

## Controle achteraf

1. Test verbinding vanaf een toegestaan en een niet-toegestaan adres.
2. Lees `pfirewall.log` voor `DROP`-regels naar de verwachte poort.
3. Leg de wijziging vast in het wijzigingslog.

## Waarschuwingen

> [!GEVAAR] Firewallwijzigingen op afstand kunnen je buitensluiten. Houd een alternatieve toegangsweg (console) klaar en test in een onderhoudsvenster.

---
id: windows-server-services-herstelopties-sc
title: Services op een server: opstarttype, herstelopties en vertraagd starten
category: windows-server
subcategory: Beheer
description: Opstarttype en herstelacties (restart bij falen) van Windows-services instellen en controleren met sc.exe en PowerShell, inclusief vertraagd automatisch starten.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [sc.exe, PowerShell, Services]
tags: [services, herstelopties, recovery options, sc failure, sc qfailure, sc config, delayed-auto, automatisch vertraagd, restart service, Set-Service, Get-Service, Win32_Service, afhankelijkheden, dependent services, serviceaccount]
wp: [B1-K2-W1, B1-K2-W2]
related: [powershell-service-controle, windows-server-diagnosepad-service-start-niet, windows-persistentie-controleren-taken-services-runkeys, ad-gmsa-gebruik-beheren]
rights: Lokale administrator
status: general
errorcodes: [1053, 1058, 1069]
source: Microsoft Learn - sc failure | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/sc-failure | unverified | niet live gecontroleerd
---
## Doel

Een belangrijke service moet na een crash automatisch herstarten, of moet pas laat in het opstartproces beginnen om een afhankelijkheid te ontlasten. Dit stel je in met herstelopties en het opstarttype.

## Wanneer gebruiken

- Een toepassingsservice valt af en moet automatisch opnieuw starten.
- Een service start te vroeg en faalt omdat een afhankelijkheid nog niet klaar is.
- Je wilt de huidige herstelinstellingen auditen.

## Commando's

Status, opstarttype en afhankelijkheden bekijken (alleen lezen).

```powershell safe
Get-Service -Name Spooler | Select-Object Name, Status, StartType, DependentServices, ServicesDependedOn
Get-CimInstance Win32_Service -Filter "Name='Spooler'" | Select-Object Name, StartName, State, StartMode, PathName
```

Herstelacties lezen.

```cmd safe
sc.exe qfailure Spooler
```

Herstelacties instellen: bij de eerste twee fouten herstarten na 60 seconden, daarna niets; teller na een dag resetten. Let op de spatie na het `=`-teken.

```cmd change admin
sc.exe failure Spooler reset= 86400 actions= restart/60000/restart/60000//0
```

Opstarttype instellen, inclusief automatisch vertraagd.

```cmd change admin
sc.exe config Spooler start= delayed-auto
```

```powershell change admin
Set-Service -Name Spooler -StartupType Automatic
```

Service herstarten.

```powershell change admin
Restart-Service -Name Spooler
```

## Parameters

| Optie | Betekenis |
| --- | --- |
| `reset=` | Seconden zonder fout waarna de foutenteller wordt gereset |
| `actions=` | Reeks `actie/vertraging(ms)`; acties zijn `restart`, `reboot`, `run`, of leeg |
| `start=` | `auto`, `delayed-auto`, `demand`, `disabled` |

## Voorbeeld

Een bedrijfsservice `AppSvc` valt weleens af. Stel in dat hij twee keer binnen een minuut automatisch herstart, en controleer met `sc.exe qfailure AppSvc`. Een derde fout herstart hem niet meer; dan wil je de oorzaak onderzoeken.

## Verwachte uitvoer

```text output
[SC] QueryServiceConfig2 SUCCESS

SERVICE_NAME: Spooler
        RESET_PERIOD (in seconds)    : 86400
        FAILURE_ACTIONS              : RESTART -- Delay = 60000 milliseconds.
                                       RESTART -- Delay = 60000 milliseconds.
```

## Veelvoorkomende fouten

- `sc` zonder `.exe` in PowerShell is een alias voor `Set-Content`; gebruik altijd `sc.exe`.
- Geen spatie na `=`: de opdracht faalt of geeft een syntaxhulp.
- `reboot` als herstelactie op een productieserver: de server herstart bij elke fout; gebruik dit alleen bewust.
- Foutcode 1069: het serviceaccount heeft een onjuist of verlopen wachtwoord.
- Foutcode 1053: de service reageerde niet binnen de tijd op het startverzoek.

## Controle achteraf

1. `sc.exe qfailure <naam>` toont de ingestelde acties.
2. Test eventueel in een testomgeving door het proces te stoppen en het herstel te observeren.
3. Voeg monitoring toe op de servicestatus.

## Waarschuwingen

> [!WAARSCHUWING] Automatisch herstarten verbergt een onderliggend probleem. Houd de service in de monitoring en onderzoek herhaalde fouten.

---
id: windows-server-nic-teaming-lbfo-set
title: NIC-teaming op Windows Server: LBFO-team en Switch Embedded Teaming
category: windows-server
subcategory: Netwerk op de server
description: Meerdere netwerkkaarten bundelen voor redundantie of doorvoer met een LBFO-team of, in combinatie met Hyper-V, Switch Embedded Teaming (SET), inclusief controle van status en gedrag.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [NIC Teaming, LBFO, SET, Hyper-V, PowerShell]
tags: [nic teaming, lbfo, New-NetLbfoTeam, Get-NetLbfoTeam, switch embedded teaming, set, New-VMSwitch, EnableEmbeddedTeaming, switch independent, lacp, load balancing, netwerkredundantie, teaming mode]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-virtual-switches, windows-server-core-sconfig, hyperv-vlan-host-vm-trunk-configuratie, windows-cluster-status-nodes]
rights: Lokale administrator
status: unverified
errorcodes: []
source: Microsoft Learn - NIC Teaming | https://learn.microsoft.com/en-us/windows-server/networking/technologies/nic-teaming/nic-teaming | unverified | niet live gecontroleerd
---
## Doel

NIC-teaming combineert twee of meer netwerkadapters tot een logische adapter, voor fouttolerantie (een kabel of switchpoort mag uitvallen) en/of meer doorvoer. Voor Hyper-V-hosts gebruik je bij voorkeur Switch Embedded Teaming (SET) op de virtuele switch.

## Wanneer gebruiken

- Een server mag niet uitvallen bij het uitvallen van een netwerkkaart of switchpoort.
- Een Hyper-V-host moet met meerdere fysieke poorten een virtuele switch voeden.

## Concept

| Modus | Uitleg |
| --- | --- |
| Switch Independent | Geen configuratie op de switch nodig; adapters mogen op verschillende switches |
| Static / LACP | Vereist overeenkomstige configuratie op de switch |
| SET | Teaming ingebouwd in de Hyper-V-switch; geen LBFO-team onder de switch |

## Commando's

Teams en adapters bekijken (alleen lezen).

```powershell safe
Get-NetAdapter | Select-Object Name, InterfaceDescription, Status, LinkSpeed
Get-NetLbfoTeam
Get-NetLbfoTeamMember
```

LBFO-team maken (niet voor gebruik onder een Hyper-V-switch op nieuwere versies; gebruik daar SET).

```powershell change admin
New-NetLbfoTeam -Name "Team1" -TeamMembers "Ethernet 1","Ethernet 2" -TeamingMode SwitchIndependent -LoadBalancingAlgorithm Dynamic
```

Hyper-V-switch met SET.

```powershell change admin
New-VMSwitch -Name "SET-Switch" -NetAdapterName "Ethernet 1","Ethernet 2" -EnableEmbeddedTeaming $true
```

Team verwijderen.

```powershell danger admin
Remove-NetLbfoTeam -Name "Team1" -Confirm:$false
```

## Parameters

| Parameter | Betekenis |
| --- | --- |
| `-TeamMembers` | Namen van de fysieke adapters |
| `-TeamingMode` | `SwitchIndependent`, `Static` of `Lacp` |
| `-LoadBalancingAlgorithm` | Bijvoorbeeld `Dynamic` of `HyperVPort` |
| `-EnableEmbeddedTeaming` | Maakt een SET-switch |

## Voorbeeld

Een host heeft twee 10 Gb-poorten verbonden met twee verschillende switches. Een SET-switch met beide adapters zorgt dat VM's online blijven als een switch uitvalt.

## Verwachte uitvoer

```text output
Name  Members                     TeamNics TeamingMode        LoadBalancingAlgorithm Status
----  -------                     -------- ----------        ---------------------- ------
Team1 {Ethernet 1, Ethernet 2}    Team1    SwitchIndependent Dynamic                Up
```

## Veelvoorkomende fouten

- Een team maken via een verbinding die zelf over een van de adapters loopt: je verliest de verbinding. Doe dit via de console.
- LACP aan serverzijde zonder LACP op de switch (of omgekeerd).
- Adapters van verschillende snelheden of fabrikanten in een team geven onvoorspelbaar gedrag.
- Een LBFO-team onder een SET-switch combineren: dat is niet de bedoeling.

## Controle achteraf

1. `Get-NetLbfoTeam` of `Get-VMSwitchTeam` toont status Up.
2. Test het wegvallen van een kabel in een onderhoudsvenster en controleer dat de verbinding blijft werken.
3. Controleer of IP-instellingen op de teamadapter staan, niet op de fysieke adapters.

## Waarschuwingen

> [!WAARSCHUWING] Doe netwerkwijzigingen aan een remote server bij voorkeur via een console of out-of-band toegang.

> [!VERIFIEER] Controleer in de Microsoft-documentatie welke teamingvorm voor jouw Windows Server-versie en workload wordt aanbevolen (LBFO versus SET).

---
id: windows-server-hardening-checklist
title: Windows Server hardening: praktische checklist met controlecommando's
category: windows-server
subcategory: Beveiliging
description: Checklist om een Windows Server te verharden: minimale rollen, SMB1 uit, firewall, beheerdersgroepen, RDP met NLA, auditing, Defender en updates, elk met een controlecommando.
kind: reference
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Windows Server, PowerShell, Hardening, GPO]
tags: [hardening, server hardening, checklist, smb1, nla, auditpol, administrators, minimale rollen, attack surface, aanvalsoppervlak, defender, firewall, baseline, beveiligingscheck, laps]
wp: [B1-K2-W1, B1-K3-W1]
related: [windows-gpo-security-baseline-hardening, cis-benchmarks-security-baselines, windows-server-firewall-rolregels-beheernetwerk, windows-server-smb-signing-diagnose, windows-laps-cmdlets-beheer, windows-defender-mpcomputerstatus]
rights: Lokale administrator; wijzigingen via GPO waar mogelijk
status: general
errorcodes: []
source: Microsoft Learn - Windows Server security | https://learn.microsoft.com/en-us/windows-server/security/security-and-assurance | unverified | niet live gecontroleerd
---
## Doel

Een verse Windows Server heeft meer aan staan dan nodig. Deze checklist helpt het aanvalsoppervlak te verkleinen. Elk punt heeft een controle die alleen leest; de wijziging zelf voer je bij voorkeur via beleid (GPO of baseline) door.

## Wanneer gebruiken

- Na een nieuwe installatie, voordat de server in productie gaat.
- Bij een periodieke controle of een audit.

## Checklist met controles

**1. Alleen nodige rollen en onderdelen.**

```powershell safe
Get-WindowsFeature | Where-Object Installed | Select-Object Name, DisplayName
```

**2. SMBv1 uitgeschakeld.**

```powershell safe
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol, RequireSecuritySignature, EncryptData
```

```powershell change admin
Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force
```

**3. Firewall aan op alle profielen.**

```powershell safe
Get-NetFirewallProfile | Select-Object Name, Enabled
```

**4. Lokale beheerders beperkt en bekend.**

```powershell safe
Get-LocalGroupMember -Group "Administrators"
```

**5. RDP alleen met Network Level Authentication (waarde 1 betekent NLA vereist).**

```powershell safe
Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -Name UserAuthentication
```

**6. Auditbeleid ingesteld.**

```cmd safe
auditpol /get /category:*
```

**7. Antivirus actief en actueel.**

```powershell safe
Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, AntivirusSignatureLastUpdated, RealTimeProtectionEnabled
```

**8. Updates actueel.**

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 3
```

**9. Unieke lokale beheerderswachtwoorden (Windows LAPS) en geen gedeelde beheerdersaccounts.**

**10. Back-up ingericht en hersteltest uitgevoerd.**

## Parameters

| Controle | Verwachte waarde |
| --- | --- |
| `EnableSMB1Protocol` | `False` |
| Firewallprofielen | `Enabled` is `True` |
| `UserAuthentication` | `1` |
| `AntivirusEnabled` | `True` |

## Voorbeeld

Je bouwt een nieuwe applicatieserver. Je voert de controles uit, past afwijkingen aan via de baseline-GPO en legt de uitkomst vast in de serverdocumentatie.

## Verwachte uitvoer

```text output
EnableSMB1Protocol RequireSecuritySignature EncryptData
------------------ ------------------------ -----------
False              True                     False
```

## Veelvoorkomende fouten

- SMBv1 uitschakelen terwijl een oud apparaat of oude toepassing het nog gebruikt: inventariseer vooraf.
- Handmatig verharden op elke server in plaats van via GPO of automatisering: de situatie raakt snel uit elkaar.
- Alleen de rol-installatie controleren en niet de gebruikers- en groepsrechten.

## Controle achteraf

1. Herhaal de controles na een aantal weken: is de configuratie gelijk gebleven?
2. Vergelijk met een erkende baseline (CIS of Microsoft Security Baseline).
3. Leg uitzonderingen met reden vast.

## Waarschuwingen

> [!WAARSCHUWING] Test beveiligingswijzigingen eerst op een testserver. Strikte instellingen kunnen toepassingen of back-up uitschakelen.

---
id: windows-server-patchprocedure-checklist
title: Patch- en onderhoudsprocedure voor een Windows Server: checklist voor, tijdens en na
category: windows-server
subcategory: Onderhoud
description: Praktische checklist voor het patchen van een Windows Server: voorbereiding, back-up, drain, uitvoering, herstart, controle van services en logs, en terugval.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Windows Update]
tags: [patchen, onderhoudsvenster, patch procedure, checklist, herstart, reboot, pending reboot, terugval, rollback, services controleren, uptime, change, wijzigingsverzoek, maintenance window]
wp: [B1-K2-W2, B1-K3-W1]
related: [patchmanagement-procedure, windows-update-hotfix-wusa, windows-server-patchniveau-inventaris-meerdere-servers, windows-server-clusternode-drain-onderhoud, windows-server-rds-sessies-beheren, windows-server-backup-wbadmin]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - Windows Server servicing | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Een vaste procedure voorkomt dat een patchronde de productie raakt. Deze checklist is een basis die je aanpast aan je eigen omgeving; het organisatiebrede beleid staat in het artikel over patchmanagement.

## Wanneer gebruiken

- Bij elke geplande patchronde voor een enkele server of een groep.
- Als sjabloon voor een change-aanvraag.

## Voor het onderhoud

1. Change goedgekeurd, onderhoudsvenster en betrokkenen geinformeerd.
2. Recente en geteste back-up of VM-snapshot aanwezig.
3. Afhankelijkheden bekend: welke toepassingen en gebruikers raken dit?
4. Voldoende vrije ruimte op het systeemvolume.
5. Gebruikers en sessies afhandelen (drain bij RDS, node leeg bij cluster).

Vrije ruimte, uptime en status van automatische services (alleen lezen).

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, SizeRemaining, Size
(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
Get-CimInstance Win32_Service -Filter "StartMode='Auto' AND State<>'Running'" | Select-Object Name, State
```

Staat er al een herstart open?

```powershell safe
Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'
```

## Tijdens het onderhoud

1. Installeer de updates (via WSUS, Windows Update of het beheerpakket).
2. Herstart de server als dat nodig is.
3. Wacht tot de server volledig is opgestart voordat je controleert.

```powershell change admin
Restart-Computer -Force
```

## Na het onderhoud

Dezelfde controle op services en een blik op recente fouten in het System-log.

```powershell safe
Get-CimInstance Win32_Service -Filter "StartMode='Auto' AND State<>'Running'" | Select-Object Name, State
Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=(Get-Date).AddHours(-1)} -MaxEvents 30 | Select-Object TimeCreated, Id, ProviderName, Message
```

Checklist:

1. Alle verwachte services draaien; de toepassing doet functioneel wat het moet.
2. Geen nieuwe kritieke fouten in System- en Application-log.
3. Monitoring en back-up werken weer.
4. Nieuwe patchniveau gedocumenteerd (zie het inventarisartikel).
5. VM-snapshot verwijderen na een afgesproken periode.
6. Gebruikers en betrokkenen informeren dat het onderhoud klaar is.

## Terugval

Mislukt een update of de toepassing: verwijder de update (zie `wusa` in het artikel over hotfixes) of herstel de VM-snapshot of back-up volgens het vooraf afgesproken plan.

## Voorbeeld

Server `APP01` wordt in het venster zaterdag 22:00 tot 23:00 gepatcht. De snapshot is om 21:55 gemaakt. Na de herstart zijn alle services gestart; de toepassing is door de eigenaar getest; de snapshot wordt na zeven dagen verwijderd.

## Veelvoorkomende fouten

- Herstarten zonder te controleren wie er is ingelogd.
- Geen back-up of snapshot.
- Controleren voordat de server klaar is met opstarten.
- Een cluster of loadbalancer niet uit rotatie gehaald.

## Controle achteraf

Zie de lijst "Na het onderhoud". Leg de uitkomst vast in het ticket.

## Waarschuwingen

> [!WAARSCHUWING] Patch nooit alle nodes van een cluster of alle domeincontrollers tegelijk. Doe ze een voor een en controleer elke stap.

---
id: windows-server-decommission-procedure
title: Windows Server buiten gebruik stellen (decommissioning): procedure
category: windows-server
subcategory: Onderhoud
description: Stappenplan om een Windows Server veilig uit dienst te nemen: afhankelijkheden controleren, back-up, uitschakelen als proef, opruimen in AD, DNS, DHCP, monitoring en back-up, en gegevens veilig vernietigen.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Windows Server, Active Directory, DNS, PowerShell]
tags: [decommission, buiten gebruik stellen, server uitfaseren, uitdienst, opruimen, remove-adcomputer, dns record verwijderen, cmdb, licenties, data wipe, eind levenscyclus, scream test, retentie]
wp: [B1-K2-W1, B1-K3-W1]
related: [server-migratie-checklist, ad-verouderde-accounts-computers-opruimen, dns-aging-scavenging-beheer, windows-server-backup-wbadmin, windows-server-storage-migration-service-concept]
rights: Beheerrechten op de server, AD, DNS en monitoringsystemen
status: general
errorcodes: []
source: Microsoft Learn - Windows Server | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (hoofd-URL)
---
## Doel

Een server uitzetten is meer dan de stekker eruit trekken. Een nette decommissioning voorkomt verrassingen (iets dat nog afhankelijk blijkt), spaart licenties en laat geen rommel of vertrouwelijke gegevens achter.

## Wanneer gebruiken

- Een server is vervangen of overbodig geworden.
- Een toepassing wordt afgesloten.

## Stappen

1. **Eigenaar en akkoord.** De dienst-eigenaar bevestigt schriftelijk dat de server weg mag.
2. **Afhankelijkheden controleren.** Wie maakt nog verbinding?

```powershell safe
Get-NetTCPConnection -State Established | Group-Object RemoteAddress | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
Get-SmbSession | Select-Object ClientComputerName, ClientUserName
```

3. **Laatste back-up** en afgesproken bewaartermijn vastleggen.
4. **Proefuitschakeling (scream test).** Zet de server uit en wacht een afgesproken periode (bijvoorbeeld twee tot vier weken) op klachten.

```powershell change admin
Stop-Computer -Force
```

5. **Opruimen in beheersystemen.** Haal de server uit monitoring, back-up, patchbeheer (WSUS), antivirusconsole en CMDB.
6. **Opruimen in AD en DNS.** Controleer eerst dat geen dienst meer naar de naam of het IP verwijst.

```powershell danger admin
Remove-ADComputer -Identity "APP01" -Confirm:$true
```

```powershell danger admin
Remove-DnsServerResourceRecord -ZoneName "contoso.local" -RRType A -Name "app01" -Force
```

7. **DHCP-reserveringen, firewallregels en certificaten** met de naam verwijderen of intrekken.
8. **Licenties vrijgeven** (bijvoorbeeld RDS-CAL's, software) en de leverancier informeren.
9. **Gegevens vernietigen.** Bij een VM verwijder je de schijfbestanden; bij fysieke schijven gebruik je een gecertificeerde wisprocedure of fysieke vernietiging.

## Parameters

| Veld | Betekenis |
| --- | --- |
| `-Identity` | Computernaam in AD |
| `-ZoneName`, `-Name` | DNS-zone en recordnaam |
| Bewaartermijn | Hoe lang back-ups en logs bewaard blijven na uitdienst |

## Voorbeeld

`APP01` is vervangen door `APP02`. Na vier weken proefuitschakeling zonder klachten wordt het computeraccount uit AD verwijderd, het A-record uit DNS, de VM-schijf na bewaartermijn vernietigd en de CMDB bijgewerkt.

## Veelvoorkomende fouten

- Een hard-gecodeerde verwijzing (IP of naam) in een toepassing of script vergeten.
- AD-object verwijderen terwijl de server nog draait of terug moet kunnen.
- Back-ups en logs bevatten persoonsgegevens en worden zonder beleid eeuwig bewaard.
- Certificaten of DNS-aliassen blijven staan en verwijzen naar een hergebruikt IP-adres.

## Controle achteraf

1. De naam is niet meer in AD, DNS, DHCP, monitoring en back-up.
2. De CMDB toont de status "uit dienst".
3. Het bewijs van gegevensvernietiging is vastgelegd.

## Waarschuwingen

> [!GEVAAR] Verwijderen uit AD en DNS en het vernietigen van schijven is niet terug te draaien. Doe dat pas na de proefperiode en met akkoord van de eigenaar.

---
id: windows-server-diagnosepad-server-traag
title: Diagnosepad: Windows Server is traag
category: windows-server
subcategory: Troubleshooting
description: Stap voor stap een trage Windows Server onderzoeken: CPU, geheugen, schijf, netwerk en processen, met PowerShell-controles en de volgende stap per uitkomst.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [PowerShell, Performance, Get-Counter, Windows Server]
tags: [server traag, performance, hoge cpu, geheugen vol, disk queue, bottleneck, get-counter, trage server, resource monitor, diagnose, prestatieprobleem, paging, hoge load, processen]
wp: [B1-K2-W2, B1-K3-W1]
related: [server-prestaties-get-counter-perfmon, windows-resource-monitor-resmon-gebruik, windows-server-sysinternals-suite-gebruik, taakbeheer-gebruiken-prestaties-diagnose]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - Get-Counter | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-counter | unverified | niet live gecontroleerd
---
## Doel

"De server is traag" kan CPU, geheugen, schijf, netwerk of een toepassing zijn. Met een vaste volgorde vind je het knelpunt zonder te gokken.

## Wanneer gebruiken

- Gebruikers melden trage toepassingen of shares.
- Een server reageert traag op RDP of PowerShell.

## Diagnosepad

**Stap 1. Wat is er veranderd?** Een recente update, herstart, nieuwe taak of piek in gebruikers? Controleer de uptime en recente gebeurtenissen.

```powershell safe
(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
```

**Stap 2. CPU.** Welke processen gebruiken CPU?

```powershell safe
Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name, Id, CPU, WorkingSet
Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 5
```

**Stap 3. Geheugen.** Is er weinig vrij geheugen en veel paging?

```powershell safe
Get-Counter '\Memory\Available MBytes','\Memory\Pages/sec' -SampleInterval 2 -MaxSamples 5
Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 10 Name, Id, @{n='MB';e={[int]($_.WorkingSet/1MB)}}
```

**Stap 4. Schijf.** Staat de schijfwachtrij hoog?

```powershell safe
Get-Counter '\PhysicalDisk(_Total)\Avg. Disk Queue Length','\PhysicalDisk(_Total)\Avg. Disk sec/Transfer' -SampleInterval 2 -MaxSamples 5
```

**Stap 5. Netwerk.**

```powershell safe
Get-Counter '\Network Interface(*)\Bytes Total/sec' -SampleInterval 2 -MaxSamples 3
```

**Stap 6. Fouten in het logboek.**

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2,3; StartTime=(Get-Date).AddHours(-2)} -MaxEvents 30 | Select-Object TimeCreated, Id, ProviderName, Message
```

## Parameters

| Teller | Wat het zegt |
| --- | --- |
| `\Processor(_Total)\% Processor Time` | Langdurig dicht bij 100 procent wijst op een CPU-knelpunt |
| `\Memory\Available MBytes` | Weinig vrij geheugen met veel paging wijst op geheugentekort |
| `\PhysicalDisk(_Total)\Avg. Disk Queue Length` | Hoge waarden samen met hoge latency wijzen op een schijfknelpunt |
| `\Memory\Pages/sec` | Hoge waarden wijzen op veel paging |

De juiste grenswaarden hangen af van je omgeving; vergelijk met een eerdere nulmeting.

## Voorbeeld

Een fileserver is 's ochtends traag. De CPU is rustig, maar de schijfwachtrij is hoog door een back-upjob die overlapt met het begin van de werkdag. Plan de back-up eerder of verlaag de belasting.

## Verwachte uitvoer

```text output
Timestamp                 CounterSamples
---------                 --------------
1-12-2026 09:14:02        \\fs01\processor(_total)\% processor time : 12,4
```

## Veelvoorkomende fouten

- Een momentopname als conclusie nemen: meet over meerdere samples en vergelijk met de normale situatie.
- Een virtuele machine beoordelen zonder naar de hostbelasting te kijken: de oorzaak kan bij de host liggen.
- Een proces doden zonder te weten wat het doet.
- Alleen naar de server kijken terwijl het probleem bij DNS, de storage of een database ligt.

## Controle achteraf

1. Meet opnieuw na de ingreep en vergelijk met de eerdere waarden.
2. Zet een baseline en alert op de belangrijkste tellers.
3. Noteer oorzaak en oplossing in het ticket.

## Waarschuwingen

> [!TIP] Leg bij een rustige situatie een nulmeting vast; zonder referentie weet je niet of een waarde afwijkt.

---
id: windows-server-diagnosepad-service-start-niet
title: Diagnosepad: een Windows-service start niet
category: windows-server
subcategory: Troubleshooting
description: Systematisch onderzoeken waarom een Windows-service niet start: Service Control Manager-events, afhankelijkheden, serviceaccount, bestandspad, rechten en veelvoorkomende foutcodes.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [Services, PowerShell, Event Viewer, sc.exe]
tags: [service start niet, service control manager, 7000, 7001, 7009, 7023, 7031, 7034, 1053, 1058, 1068, 1069, afhankelijkheid, serviceaccount, Get-WinEvent, sc qc, diagnose]
wp: [B1-K2-W2, B1-K3-W1]
related: [windows-server-services-herstelopties-sc, powershell-service-controle, ad-gmsa-gebruik-beheren, windows-server-vss-writers-diagnose]
rights: Lokale administrator
status: general
errorcodes: [1053, 1058, 1068, 1069, 7000, 7001, 7009, 7023, 7031, 7034]
source: Microsoft Learn - Service Control Manager | https://learn.microsoft.com/en-us/windows/win32/services/service-control-manager | unverified | niet live gecontroleerd
---
## Doel

Een service weigert te starten, valt direct weer uit of blijft op "Starting" hangen. Met de juiste volgorde vind je of het gaat om een afhankelijkheid, een account, een bestand of de toepassing zelf.

## Wanneer gebruiken

- Bij Start-Service of services.msc verschijnt een foutmelding.
- Een service stopt direct na het starten.
- Na een herstart start een automatische service niet.

## Diagnosepad

**Stap 1. Configuratie en status.**

```powershell safe
Get-Service -Name AppSvc | Select-Object Name, Status, StartType, ServicesDependedOn
Get-CimInstance Win32_Service -Filter "Name='AppSvc'" | Select-Object Name, StartName, StartMode, State, PathName
```

```cmd safe
sc.exe qc AppSvc
```

**Stap 2. Eventlog van de Service Control Manager.**

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Service Control Manager'; StartTime=(Get-Date).AddHours(-4)} -MaxEvents 30 | Select-Object TimeCreated, Id, Message
```

**Stap 3. Controleer afhankelijkheden.** Start de afhankelijke service eerst.

**Stap 4. Account.** Is het wachtwoord van het serviceaccount geldig, heeft het account het recht "Aanmelden als service" en zijn de bestandsrechten juist?

**Stap 5. Bestandspad.** Bestaat het uitvoerbare bestand op het pad uit `PathName` en is het niet geblokkeerd door antivirus of AppLocker?

**Stap 6. Toepassingslog.** Veel toepassingen schrijven een eigen log of een Application-event dat de werkelijke oorzaak toont.

## Parameters

| Code of event | Betekenis |
| --- | --- |
| 1053 | Service reageerde niet tijdig op het startverzoek |
| 1058 | Service staat uitgeschakeld of heeft geen ingeschakelde apparaten |
| 1068 | Een afhankelijke service of groep kon niet starten |
| 1069 | Aanmelding mislukt: account of wachtwoord onjuist |
| Event 7000 | Service kon niet starten, met een foutreden |
| Event 7001 | Service is afhankelijk van een service die niet kon starten |
| Event 7009 | Timeout bij wachten op de service |
| Event 7031 / 7034 | Service is onverwacht beeindigd |

## Voorbeeld

Een service meldt 1069. Het serviceaccount `CONTOSO\svc-app` heeft een verlopen wachtwoord. Na het resetten en bijwerken van het wachtwoord in de service start hij. Overweeg een group Managed Service Account zodat dit probleem niet terugkomt.

## Verwachte uitvoer

```text output
TimeCreated          Id Message
-----------          -- -------
1-12-2026 08:03:11 7000 De service AppSvc kan niet worden gestart vanwege de volgende fout: De service is niet aangemeld.
```

De exacte tekst is voorbeeldtekst en wijkt per taal en toepassing af.

## Veelvoorkomende fouten

- De service direct herstarten zonder het eventlog te lezen.
- Het wachtwoord wijzigen in AD maar niet in de service.
- Een afhankelijkheid negeren die niet start.
- De service verplaatsen of het pad aanpassen zonder `sc.exe config`.

## Controle achteraf

1. `Get-Service` toont `Running` en de toepassing werkt.
2. Herstart de server in een onderhoudsvenster en controleer of de service vanzelf start.
3. Leg herstelopties vast (zie het artikel over service-herstelopties).

## Waarschuwingen

> [!WAARSCHUWING] Zet het serviceaccount niet "even" op een beheerdersaccount om het probleem op te lossen. Zoek de ontbrekende rechten.

---
id: windows-server-diagnosepad-disk-vol
title: Diagnosepad: schijf vol op een Windows Server
category: windows-server
subcategory: Troubleshooting
description: Systematisch vinden en veilig opruimen wat een systeem- of datavolume vult: grootste mappen, logs, dumps, schaduwkopieen, componentstore en quota's, met controles voordat je iets verwijdert.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gemiddeld
tech: [PowerShell, DISM, NTFS, VSS]
tags: [schijf vol, disk full, vrije ruimte, c: vol, winsxs, componentstore, dism analyzecomponentstore, geheugendump, memory.dmp, logbestanden, iis logs, shadow copies, softwaredistribution, opruimen, volume vol, diskruimte]
wp: [B1-K2-W2, B1-K3-W1]
related: [windows-update-vrije-schijfruimte, windows-opslagopruiming-storage-sense, windows-server-shadow-copies-vorige-versies, fsrm-quota-file-screening-beheer, sfc-dism-systeembestanden-herstellen]
rights: Lokale administrator
status: general
errorcodes: []
source: Microsoft Learn - DISM image management | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/dism-image-management-command-line-options-s14 | unverified | niet live gecontroleerd
---
## Doel

Een vol volume laat services falen, updates mislukken en back-ups stoppen. Dit pad helpt snel te vinden wat de ruimte gebruikt en wat je veilig kunt opruimen.

## Wanneer gebruiken

- Een alert meldt weinig vrije ruimte.
- Updates of installaties falen door te weinig ruimte.

## Diagnosepad

**Stap 1. Welk volume en hoeveel?**

```powershell safe
Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, FileSystemLabel, @{n='VrijGB';e={[math]::Round($_.SizeRemaining/1GB,1)}}, @{n='TotaalGB';e={[math]::Round($_.Size/1GB,1)}}
```

**Stap 2. Grootste mappen op het volume (kan lang duren op grote volumes).**

```powershell safe
Get-ChildItem C:\ -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
  [pscustomobject]@{ Map = $_.FullName; GB = [math]::Round((Get-ChildItem $_.FullName -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum/1GB,2) }
} | Sort-Object GB -Descending | Select-Object -First 10
```

**Stap 3. Bekende verdachten.**

- Grote logbestanden (bijvoorbeeld IIS-logs of toepassingslogs).
- Geheugendumps (`C:\Windows\MEMORY.DMP`, minidumps).
- Updatecache `C:\Windows\SoftwareDistribution\Download`.
- Schaduwkopieen.
- De componentstore (WinSxS).

```cmd safe
vssadmin list shadowstorage
```

Grootte van de componentstore analyseren (alleen lezen).

```cmd safe
dism /online /cleanup-image /analyzecomponentstore
```

**Stap 4. Opruimen waar het veilig kan.** De componentstore ruim je alleen op met DISM, nooit door bestanden in `WinSxS` te verwijderen.

```cmd change admin
dism /online /cleanup-image /startcomponentcleanup
```

Een oude geheugendump verwijderen na akkoord van de eigenaar.

```powershell danger admin
Remove-Item C:\Windows\MEMORY.DMP
```

## Parameters

| Opdracht | Betekenis |
| --- | --- |
| `dism /analyzecomponentstore` | Toont de grootte en aanbevolen opschoning van de componentstore |
| `dism /startcomponentcleanup` | Ruimt vervangen componenten op |
| `vssadmin list shadowstorage` | Toont ruimte voor schaduwkopieen |

## Voorbeeld

`C:` van een toepassingsserver is nog 2 GB vrij. De grootste map blijkt `C:\inetpub\logs` met 40 GB aan oude logs. Na akkoord van de eigenaar en een back-up van de logs verwijder je de oudste en stel je een bewaarbeleid in.

## Verwachte uitvoer

```text output
DriveLetter FileSystemLabel VrijGB TotaalGB
----------- --------------- ------ --------
C                              2,1     80,0
D           Data             410,3    931,5
```

## Veelvoorkomende fouten

- Bestanden handmatig uit `WinSxS` of `System32` verwijderen: dit beschadigt de installatie.
- Logs verwijderen zonder te weten of ze voor audit nodig zijn.
- Het volume uitbreiden zonder oorzaak te vinden: het probleem keert terug.
- Een quota (FSRM) of een volume-limiet van schaduwkopieen als "schijf vol" aanzien.

## Controle achteraf

1. `Get-Volume` toont voldoende vrije ruimte.
2. Controleer of services die faalden weer werken.
3. Zet een alert op een drempel (bijvoorbeeld 20 procent vrij) en een bewaarbeleid voor logs.

## Waarschuwingen

> [!GEVAAR] Verwijder geen systeembestanden of databasebestanden om ruimte te winnen. Maak eerst een back-up en bevestig met de eigenaar wat weg mag.

