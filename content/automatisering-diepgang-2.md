---
id: powershell-grote-bestanden-vinden
title: Grote bestanden vinden met PowerShell
category: automatisering
subcategory: PowerShell-recepten
description: Met Get-ChildItem, Sort-Object en Select-Object de grootste bestanden onder een map vinden en als rapport exporteren, zonder iets te verwijderen.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: beginner
tech: [PowerShell, Windows]
tags: [grote bestanden, large files, schijfruimte, disk space, Get-ChildItem, Sort-Object, Select-Object, Length, recurse, rapport, opschonen, top 20, bestandsgrootte]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-oude-bestanden-opruimen-whatif, powershell-dubbele-bestanden-hash-vinden, powershell-sort-group-measure-select-recepten]
status: unverified
source: Microsoft Learn - Get-ChildItem | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-childitem | unverified | niet live gecontroleerd
---
## Doel

Een schijf die volloopt heeft meestal een paar grote bestanden als oorzaak. Dit recept toont de grootste bestanden onder een map, zodat je gericht kunt beslissen wat weg kan. Het eerste commando leest alleen.

## Wanneer gebruik je dit?

- Een volume heeft weinig vrije ruimte en je zoekt de grootste verbruikers.
- Je wilt een rapport (CSV) voor de eigenaar van een share.
- Je bereidt een opschoonactie voor en wilt eerst weten wat er ligt.

## Commando's

Top 20 grootste bestanden onder `D:\Data`, grootte in MB:

```powershell safe
Get-ChildItem -Path D:\Data -Recurse -File -Force -ErrorAction SilentlyContinue |
  Sort-Object Length -Descending |
  Select-Object -First 20 FullName,
    @{Name='MB';Expression={[math]::Round($_.Length/1MB,1)}},
    LastWriteTime
```

Alleen bestanden groter dan 500 MB, export naar CSV (schrijft een rapportbestand, wijzigt de bron niet):

```powershell change
Get-ChildItem -Path D:\Data -Recurse -File -Force -ErrorAction SilentlyContinue |
  Where-Object { $_.Length -gt 500MB } |
  Select-Object FullName, @{n='MB';e={[math]::Round($_.Length/1MB,1)}}, LastWriteTime |
  Export-Csv -Path C:\Temp\grote-bestanden.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Recurse` | ook submappen doorlopen |
| `-File` | alleen bestanden, geen mappen |
| `-Force` | ook verborgen en systeembestanden |
| `-ErrorAction SilentlyContinue` | toegang-geweigerd-fouten onderdrukken (zie waarschuwing) |
| `Length` | grootte in bytes; `1MB` is een PowerShell-constante |

## Voorbeelduitvoer

```text output
FullName                          MB LastWriteTime
--------                          -- -------------
D:\Data\Backup\vm01.vhdx       81920 12-11-2026 03:10:44
D:\Data\Export\dump.bak        10240 01-11-2026 22:05:10
```

## Veelvoorkomende fouten

- Het rapport mist bestanden: zonder voldoende rechten worden mappen met toegang geweigerd stil overgeslagen.
- Zeer lange paden geven fouten op oudere Windows-versies.
- Op een share met miljoenen bestanden duurt dit minuten; draai het buiten kantooruren.

## Controle achteraf

Controleer het CSV-bestand en vergelijk de som met de gebruikte ruimte in Verkenner of met `Get-PSDrive D`.

> [!LET OP] Met `SilentlyContinue` zie je niet welke mappen onleesbaar waren. Draai bij twijfel zonder die parameter of met een account dat alle mappen mag lezen.

> [!WAARSCHUWING] Verwijder nooit direct op basis van deze lijst. Een groot bestand kan een actieve database, VHDX of back-up zijn. Overleg met de eigenaar.
---
id: powershell-dubbele-bestanden-hash-vinden
title: Dubbele bestanden vinden met Get-FileHash
category: automatisering
subcategory: PowerShell-recepten
description: Dubbele bestanden herkennen aan inhoud (hash) in plaats van naam, met een gefaseerde aanpak waarbij eerst op grootte wordt gegroepeerd en daarna gehasht.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [dubbele bestanden, duplicates, Get-FileHash, SHA256, hash, Group-Object, deduplicatie, opschonen, schijfruimte, file hash]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-grote-bestanden-vinden, powershell-oude-bestanden-opruimen-whatif, powershell-sort-group-measure-select-recepten]
status: unverified
source: Microsoft Learn - Get-FileHash | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash | unverified | niet live gecontroleerd
---
## Doel

Twee bestanden met dezelfde inhoud hebben dezelfde hash, ook als de naam verschilt. Dit recept vindt zulke dubbelen zonder alles te hashen: alleen bestanden met een gelijke grootte komen in aanmerking.

## Wanneer gebruik je dit?

- Een gedeelde map bevat veel kopieen van dezelfde documenten of installers.
- Je wilt weten hoeveel ruimte ontdubbelen oplevert.

## Commando's

Groepeer op grootte (goedkoop) en hash alleen de kandidaten. Dit leest alleen.

```powershell safe
$files = Get-ChildItem -Path D:\Data -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Length -gt 0 }
$candidates = $files | Group-Object Length | Where-Object Count -gt 1 | ForEach-Object Group
$dupes = $candidates |
  Get-FileHash -Algorithm SHA256 |
  Group-Object Hash | Where-Object Count -gt 1
$dupes | ForEach-Object {
  [pscustomobject]@{ Hash = $_.Name; Aantal = $_.Count; Paden = ($_.Group.Path -join '; ') }
}
```

Rapport opslaan:

```powershell change
$dupes | ForEach-Object {
  [pscustomobject]@{ Hash = $_.Name; Aantal = $_.Count; Paden = ($_.Group.Path -join '; ') }
} | Export-Csv C:\Temp\dubbelen.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Algorithm SHA256` | hash-algoritme; SHA256 is de standaard in Windows PowerShell 5.1 en later |
| `Group-Object Length` | eerste filter: een verschillende grootte kan nooit gelijk zijn |
| `Group-Object Hash` | tweede filter: gelijke hash betekent gelijke inhoud |

## Voorbeelduitvoer

```text output
Hash        Aantal Paden
----        ------ -----
9F86D081...      3 D:\Data\a\setup.exe; D:\Data\b\setup (1).exe; D:\Data\old\setup.exe
```

## Veelvoorkomende fouten

- Bestanden in gebruik (vergrendeld) geven een leesfout en worden overgeslagen.
- Hashen van veel grote bestanden duurt lang en belast de schijf.
- Nulbyte-bestanden zijn allemaal gelijk; daarom worden ze uitgesloten.

## Controle achteraf

Controleer een paar groepen handmatig met `Get-FileHash` op twee paden.

> [!WAARSCHUWING] Dit recept verwijdert niets. Verwijder pas na controle en bewaar altijd een exemplaar. Dubbele bestanden kunnen bewust zijn (per applicatie of per gebruiker).

> [!INFO] Heb je Windows Server met de rol Data Deduplication, dan is dat de systeemoplossing op blokniveau. Dit recept is voor een eenmalige analyse.
---
id: powershell-ntfs-rechten-rapport-get-acl
title: NTFS-rechten rapporteren met Get-Acl
category: automatisering
subcategory: PowerShell-recepten
description: Rechten op mappen uitlezen met Get-Acl en als platte tabel exporteren, inclusief overgeerfde rechten en eigenaar.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, NTFS, Windows]
tags: [get-acl, ntfs, rechten, permissions, acl, access control list, rapport, eigenaar, owner, IdentityReference, FileSystemRights, inheritance, audit]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-shares-en-rechten-exporteren, powershell-csv-json-xml-verwerken, powershell-lokale-admins-inventariseren-meerdere-pcs]
status: unverified
source: Microsoft Learn - Get-Acl | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/get-acl | unverified | niet live gecontroleerd
---
## Doel

Een overzicht maken van wie welke rechten heeft op mappen, bijvoorbeeld voor een audit of een toegangsreview. Het script leest alleen de rechten.

## Wanneer gebruik je dit?

- Een eigenaar wil weten wie toegang heeft tot een projectmap.
- Je zoekt mappen waar `Everyone` of `Domain Users` schrijfrechten heeft.
- Je documenteert de rechten voor een migratie.

## Commando's

Rechten van een map, een regel per toegangsregel:

```powershell safe
(Get-Acl -Path D:\Data\Projecten).Access |
  Select-Object IdentityReference, FileSystemRights, AccessControlType, IsInherited, InheritanceFlags
```

Submappen tot twee niveaus diep, naar CSV:

```powershell change
Get-ChildItem -Path D:\Data -Directory -Recurse -Depth 1 -ErrorAction SilentlyContinue | ForEach-Object {
  $acl = Get-Acl -Path $_.FullName
  foreach ($r in $acl.Access) {
    [pscustomobject]@{
      Pad        = $_.FullName
      Eigenaar   = $acl.Owner
      Identiteit = $r.IdentityReference.ToString()
      Rechten    = $r.FileSystemRights.ToString()
      Type       = $r.AccessControlType.ToString()
      Geerfd     = $r.IsInherited
    }
  }
} | Export-Csv C:\Temp\ntfs-rechten.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Veld | Betekenis |
|---|---|
| `IdentityReference` | gebruiker of groep |
| `FileSystemRights` | bijvoorbeeld `FullControl`, `Modify, Synchronize` of `ReadAndExecute, Synchronize` |
| `AccessControlType` | `Allow` of `Deny` |
| `IsInherited` | `True` als het recht van een bovenliggende map komt |
| `-Depth` | beperkt de diepte van `-Recurse`; beschikbaar in PowerShell 5.0 en hoger |

## Voorbeelduitvoer

```text output
IdentityReference      FileSystemRights    AccessControlType IsInherited
-----------------      ----------------    ----------------- -----------
CONTOSO\GG-Projecten   Modify, Synchronize Allow             False
BUILTIN\Administrators FullControl         Allow             True
```

## Veelvoorkomende fouten

- Toegang geweigerd bij het lezen van de ACL: gebruik een account met leesrechten op de beveiliging van die mappen.
- Verweesde SID's (verwijderde accounts) verschijnen als `S-1-5-21-...`; rapporteer ze apart.
- Zeer diepe structuren maken het rapport onleesbaar; beperk met `-Depth`.

## Controle achteraf

Vergelijk een map uit het rapport met het tabblad Beveiliging in Verkenner.

> [!TIP] Rapporteer rechten bij voorkeur per groep, niet per gebruiker. Toegang via groepen is te beheren; losse gebruikersrechten zijn een bevinding.

> [!WAARSCHUWING] Het rapport bevat accountnamen. Bewaar het op een beveiligde plek.
---
id: powershell-shares-en-rechten-exporteren
title: SMB-shares en sharerechten exporteren
category: automatisering
subcategory: PowerShell-recepten
description: Alle SMB-shares op een bestandsserver met pad en sharerechten uitlezen via Get-SmbShare en Get-SmbShareAccess en als rapport exporteren.
kind: script
platform: Windows Server 2012 R2 en hoger, Windows 10/11, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, SMB, Windows Server]
tags: [smb, share, shares, Get-SmbShare, Get-SmbShareAccess, sharerechten, share permissions, bestandsserver, file server, export, rapport, net share]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-ntfs-rechten-rapport-get-acl, powershell-remoting-invoke-command, powershell-csv-json-xml-verwerken]
status: unverified
source: Microsoft Learn - SmbShare-module | https://learn.microsoft.com/en-us/powershell/module/smbshare/ | unverified | niet live gecontroleerd
---
## Doel

Een overzicht van welke mappen worden gedeeld en wie via de share toegang heeft. Effectieve toegang is de combinatie van sharerechten en NTFS-rechten; dit artikel dekt de sharekant.

## Wanneer gebruik je dit?

- Inventarisatie voor een migratie of audit van een bestandsserver.
- Controle op shares met `Everyone` of onverwachte paden.

## Commando's

Shares zonder de verborgen standaardshares:

```powershell safe
Get-SmbShare | Where-Object { -not $_.Special } |
  Select-Object Name, Path, Description
```

Sharerechten per share, naar CSV:

```powershell change
Get-SmbShare | Where-Object { -not $_.Special } | ForEach-Object {
  $share = $_
  Get-SmbShareAccess -Name $share.Name | ForEach-Object {
    [pscustomobject]@{
      Share   = $share.Name
      Pad     = $share.Path
      Account = $_.AccountName
      Recht   = $_.AccessRight
      Type    = $_.AccessControlType
    }
  }
} | Export-Csv C:\Temp\shares.csv -NoTypeInformation -Encoding UTF8
```

Op een andere server (remoting moet aanstaan):

```powershell safe
Invoke-Command -ComputerName FS01 -ScriptBlock { Get-SmbShare | Where-Object { -not $_.Special } }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Special` | `True` voor beheershares zoals `C$` en `IPC$` |
| `AccessRight` | `Full`, `Change` of `Read` |
| `-CimSession` | alternatief voor `Invoke-Command` bij de SmbShare-cmdlets |

## Veelvoorkomende fouten

- Geen toegang: voor `Get-SmbShareAccess` zijn meestal beheerdersrechten op de server nodig.
- Een share die naar een niet-bestaand pad verwijst staat wel in de lijst; controleer met `Test-Path`.
- Op oude Windows-versies ontbreken de cmdlets; gebruik daar `net share`.

## Controle achteraf

Vergelijk het aantal shares met de uitvoer van `net share` op de server.

> [!LET OP] Sharerechten `Everyone: Full` komen veel voor als de NTFS-rechten de echte beperking vormen. Beoordeel daarom altijd beide lagen samen.
---
id: powershell-lokale-admins-inventariseren-meerdere-pcs
title: Lokale beheerders inventariseren op meerdere computers
category: automatisering
subcategory: PowerShell-recepten
description: De leden van de lokale groep Administrators op meerdere computers ophalen met Invoke-Command en Get-LocalGroupMember, met afhandeling van onbereikbare machines.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, WinRM, Windows]
tags: [lokale admin, local administrators, Get-LocalGroupMember, Invoke-Command, inventarisatie, audit, privileged accounts, remoting, least privilege, meerdere computers]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-remoting-invoke-command, powershell-foutafhandeling-try-catch, lokale-gebruikers-groepen]
status: unverified
source: Microsoft Learn - Get-LocalGroupMember | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/get-localgroupmember | unverified | niet live gecontroleerd
---
## Doel

Vaststellen wie lokaal beheerder is op een set computers. Onverwachte leden zijn een veelvoorkomende auditbevinding.

## Wanneer gebruik je dit?

- Periodieke controle op least privilege.
- Na een incident of na het overnemen van een omgeving.

## Voorwaarden

PowerShell Remoting moet bereikbaar zijn (zie het remoting-artikel) en je account moet beheerder zijn op de doelcomputers.

## Commando's

Een computer:

```powershell safe
Invoke-Command -ComputerName PC001 -ScriptBlock {
  Get-LocalGroupMember -Group 'Administrators' | Select-Object Name, ObjectClass, PrincipalSource
}
```

Lijst uit een tekstbestand, met foutafhandeling, naar CSV:

```powershell change
$computers = Get-Content C:\Temp\computers.txt
$result = foreach ($pc in $computers) {
  try {
    Invoke-Command -ComputerName $pc -ErrorAction Stop -ScriptBlock {
      Get-LocalGroupMember -Group 'Administrators' |
        Select-Object @{n='Computer';e={$env:COMPUTERNAME}}, Name, ObjectClass, PrincipalSource
    }
  } catch {
    [pscustomobject]@{ Computer = $pc; Name = "FOUT: $($_.Exception.Message)"; ObjectClass = ''; PrincipalSource = '' }
  }
}
$result | Export-Csv C:\Temp\lokale-admins.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Veld | Betekenis |
|---|---|
| `-Group` | naam van de lokale groep; op een niet-Engelstalige Windows kan de naam afwijken |
| `PrincipalSource` | bijvoorbeeld `Local` of `ActiveDirectory` |

## Voorbeelduitvoer

```text output
Computer Name                 ObjectClass PrincipalSource
-------- ----                 ----------- ---------------
PC001    PC001\Administrator  User        Local
PC001    CONTOSO\Domain Admins Group      ActiveDirectory
```

## Veelvoorkomende fouten

- WinRM-fout: de computer staat uit, de firewall blokkeert of remoting staat niet aan.
- In Windows PowerShell 5.1 kan `Get-LocalGroupMember` falen als de groep een verweesde SID bevat.

> [!VERIFIEER] Het gedrag bij verweesde SID's verschilt per Windows- en PowerShell-versie. Test op een bekende computer en gebruik anders `net localgroup Administrators`.

## Controle achteraf

Vergelijk een computer uit het rapport met `lusrmgr.msc` of `net localgroup Administrators`.

> [!WAARSCHUWING] Dit script leest alleen. Verwijder leden niet automatisch: het ingebouwde Administrator-account en een beheergroep horen er vaak bewust te staan.
---
id: powershell-geinstalleerde-software-inventaris
title: Geinstalleerde software inventariseren via het register en Get-Package
category: automatisering
subcategory: PowerShell-recepten
description: Een lijst van geinstalleerde programma's maken uit de Uninstall-registersleutels, waarom Win32_Product daarvoor ongeschikt is en hoe je dit naar meerdere computers uitbreidt.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Windows, Registry]
tags: [software inventaris, installed software, geinstalleerde programma's, Uninstall, registry, Get-Package, Win32_Product, WOW6432Node, DisplayName, DisplayVersion, licenties, audit]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-cim-wmi-systeeminventaris, licentiebeheer-software-inventaris, powershell-remoting-invoke-command]
status: unverified
source: Microsoft Learn - Get-Package | https://learn.microsoft.com/en-us/powershell/module/packagemanagement/get-package | unverified | niet live gecontroleerd
---
## Doel

Weten welke software op een computer staat, met versie en uitgever. Dit is de basis voor licentiebeheer, patchbeleid en het vinden van ongewenste software.

## Wanneer gebruik je dit?

- Audit of licentiecontrole.
- Zoeken naar computers met een verouderde versie van een programma.

> [!WAARSCHUWING] Gebruik niet `Get-WmiObject Win32_Product` of `Get-CimInstance Win32_Product` voor een inventaris. Het opvragen daarvan staat bekend om het starten van een consistentiecontrole van alle MSI-pakketten, wat traag is en herstelacties kan veroorzaken. Gebruik het register.

## Commando's

Lokaal, 64-bit en 32-bit programma's samen:

```powershell safe
$paden = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
         'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
Get-ItemProperty -Path $paden -ErrorAction SilentlyContinue |
  Where-Object { $_.DisplayName } |
  Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
  Sort-Object DisplayName
```

Op meerdere computers met een CSV als resultaat:

```powershell change
$computers = Get-Content C:\Temp\computers.txt
$rapport = Invoke-Command -ComputerName $computers -ErrorAction SilentlyContinue -ScriptBlock {
  $p = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
       'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
  Get-ItemProperty $p -ErrorAction SilentlyContinue | Where-Object DisplayName |
    Select-Object DisplayName, DisplayVersion, Publisher
}
$rapport | Select-Object PSComputerName, DisplayName, DisplayVersion, Publisher |
  Export-Csv C:\Temp\software.csv -NoTypeInformation -Encoding UTF8
```

Alternatief via PackageManagement:

```powershell safe
Get-Package -ProviderName Programs, msi | Select-Object Name, Version, ProviderName
```

## Parameters

| Veld | Betekenis |
|---|---|
| `DisplayName` | naam zoals in Apps en onderdelen |
| `DisplayVersion` | versie volgens het installatieprogramma |
| `InstallDate` | niet altijd gevuld en vaak in de vorm `yyyymmdd` |
| `PSComputerName` | door remoting toegevoegde computernaam |

## Veelvoorkomende fouten

- Programma's per gebruiker (onder `HKCU`) staan niet onder `HKLM`; die vraag je per gebruikersprofiel op.
- Moderne Store-apps staan er niet in; gebruik daarvoor `Get-AppxPackage`.
- Portable programma's zonder installatie zijn onzichtbaar voor deze methode.

## Controle achteraf

Vergelijk de lijst met Apps en onderdelen in Instellingen voor een computer.

> [!LET OP] Het register is zo betrouwbaar als de installatieprogramma's. Gebruik de lijst als aanwijzing, niet als sluitend bewijs voor een licentie-audit.
---
id: powershell-services-auto-start-gestopt-rapport
title: Services met automatische start die niet draaien rapporteren
category: automatisering
subcategory: PowerShell-recepten
description: Services met StartMode Auto die niet in de status Running staan vinden met Get-CimInstance, met uitleg over services die bewust stoppen.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Windows, Services]
tags: [services, diensten, automatic, Auto, stopped, gestopt, Win32_Service, Get-CimInstance, Get-Service, delayed start, trigger start, monitoring, health check]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-service-controle, powershell-cim-wmi-systeeminventaris, powershell-remoting-invoke-command]
status: unverified
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | unverified | niet live gecontroleerd
---
## Doel

Na een herstart of storing snel zien welke services die hadden moeten starten niet draaien. Het script leest alleen.

## Wanneer gebruik je dit?

- Na patchen of een herstart van een server.
- Als dagelijkse controle met een melding bij afwijkingen.

## Commando's

Services met automatische start die niet draaien:

```powershell safe
Get-CimInstance -ClassName Win32_Service -Filter "StartMode='Auto' AND State<>'Running'" |
  Select-Object Name, DisplayName, State, StartMode, StartName, ExitCode |
  Sort-Object Name
```

Op meerdere servers, resultaat per server:

```powershell safe
Invoke-Command -ComputerName SRV01, SRV02 -ScriptBlock {
  Get-CimInstance Win32_Service -Filter "StartMode='Auto' AND State<>'Running'" |
    Select-Object Name, State, ExitCode
}
```

Een gevonden service bewust starten (wijzigt de toestand):

```powershell change admin
Start-Service -Name Spooler
```

## Parameters

| Veld | Betekenis |
|---|---|
| `StartMode` | `Auto`, `Manual` of `Disabled` |
| `State` | `Running`, `Stopped` en andere toestanden |
| `StartName` | account waaronder de service draait |
| `ExitCode` | laatste afsluitcode; 0 betekent normaal gestopt |

## Voorbeelduitvoer

```text output
Name       DisplayName             State   StartMode StartName                    ExitCode
----       -----------             -----   --------- ---------                    --------
MapsBroker Downloaded Maps Manager Stopped Auto      NT AUTHORITY\NetworkService  0
```

## Veelvoorkomende fouten

- Valse meldingen: sommige services met `Auto` starten bewust alleen op een trigger of stoppen zichzelf als er niets te doen is. Maak een uitzonderingenlijst voor bekende gevallen.
- Services met vertraagde start (delayed) kunnen kort na het opstarten nog niet draaien; draai de controle niet direct na het booten.
- `-Filter` gebruikt WQL-syntax; zet de waarden tussen enkele aanhalingstekens.

## Controle achteraf

Controleer een gemelde service met `Get-Service -Name <naam>` en in het Windows-logboek (Systeem) op servicefouten.

> [!TIP] Bewaar een uitzonderingenlijst in een apart bestand, zodat de controle alleen meldt wat echt afwijkt.

> [!WAARSCHUWING] Zet niet automatisch alle gestopte services aan. Een gestopte service kan bewust uitgeschakeld zijn.
---
id: powershell-geplande-taken-inventariseren-status
title: Geplande taken inventariseren met laatste resultaat
category: automatisering
subcategory: PowerShell-recepten
description: Alle geplande taken van een computer met status, laatste uitvoertijd en laatste resultaat opvragen via Get-ScheduledTask en Get-ScheduledTaskInfo.
kind: script
platform: Windows 10/11, Windows Server 2012 R2 en hoger, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Windows, Taakplanner]
tags: [geplande taken, scheduled tasks, Get-ScheduledTask, Get-ScheduledTaskInfo, LastTaskResult, LastRunTime, taakplanner, inventaris, audit, persistence]
wp: [P2-K1-W2, B1-K3-W1]
related: [geplande-taak-powershell, windows-taakplanner-troubleshooting, windows-taakplanner-schtasks]
status: unverified
source: Microsoft Learn - ScheduledTasks-module | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/ | unverified | niet live gecontroleerd
---
## Doel

Overzicht van welke taken er draaien, onder welk account, en welke de laatste keer zijn mislukt. Nuttig bij beheer en bij het opsporen van onbekende taken.

## Wanneer gebruik je dit?

- Je neemt een server over en wilt weten wat er automatisch draait.
- Een taak lijkt niet te lopen en je wilt het laatste resultaat zien.

## Commando's

Taken buiten de Microsoft-map, met laatste resultaat:

```powershell safe
Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' } | ForEach-Object {
  $info = $_ | Get-ScheduledTaskInfo
  [pscustomobject]@{
    Taak             = $_.TaskName
    Pad              = $_.TaskPath
    Status           = $_.State
    Account          = $_.Principal.UserId
    LaatsteRun       = $info.LastRunTime
    LaatsteResultaat = $info.LastTaskResult
    VolgendeRun      = $info.NextRunTime
  }
} | Sort-Object Taak
```

Naar CSV, op een andere server:

```powershell change
Invoke-Command -ComputerName SRV01 -ScriptBlock {
  Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' } |
    Select-Object TaskName, TaskPath, State
} | Export-Csv C:\Temp\taken-srv01.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Veld | Betekenis |
|---|---|
| `State` | `Ready`, `Running` of `Disabled` |
| `Principal.UserId` | account waaronder de taak draait |
| `LastTaskResult` | 0 betekent geslaagd; andere waarden zijn een foutcode van de taak of de scheduler |

## Voorbeelduitvoer

```text output
Taak        Pad Status Account LaatsteRun          LaatsteResultaat VolgendeRun
----        --- ------ ------- ----------          ---------------- -----------
Backup-Logs \   Ready  SYSTEM  01-12-2026 02:00:00 0                02-12-2026 02:00:00
```

## Veelvoorkomende fouten

- Een taak die nog nooit is uitgevoerd heeft een afwijkend resultaat en een lege of vreemde laatste runtijd; behandel dat niet als fout.
- Voor taken van andere gebruikers kan een niet-verhoogde sessie minder tonen.

> [!VERIFIEER] Zoek de betekenis van een specifieke resultaatcode op in de Microsoft-documentatie voordat je erop handelt.

## Controle achteraf

Open de Taakplanner (`taskschd.msc`) en vergelijk de status van een taak.

> [!WAARSCHUWING] Onbekende taken onder het systeemaccount of met verborgen commando's zijn een beveiligingsaanwijzing, geen reden om direct te verwijderen. Onderzoek eerst.
---
id: ad-groepslidmaatschappen-exporteren-powershell
title: AD-groepslidmaatschappen exporteren met PowerShell
category: automatisering
subcategory: Active Directory-recepten
description: De leden van een of meer AD-groepen (ook geneste) exporteren met Get-ADGroupMember en de groepen van een gebruiker opvragen met Get-ADPrincipalGroupMembership.
kind: script
platform: Windows Server met RSAT-module ActiveDirectory, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Active Directory]
tags: [active directory, ad, groepen, groups, lidmaatschap, Get-ADGroupMember, Get-ADPrincipalGroupMembership, Recursive, geneste groepen, export, audit, RSAT]
wp: [P2-K1-W2, B1-K3-W1]
related: [ad-gebruikers-groepen-powershell, powershell-ad-rapportage-script, ad-lege-groepen-vinden-powershell]
status: unverified
source: Microsoft Learn - ActiveDirectory-module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | unverified | niet live gecontroleerd
---
## Doel

Vastleggen wie lid is van welke groep, bijvoorbeeld voor een toegangsreview of voor een kopie van de rechten van een collega.

## Wanneer gebruik je dit?

- Een manager vraagt wie toegang heeft tot een gevoelige groep.
- Je wilt de groepen van een gebruiker overnemen voor een nieuwe medewerker.

## Voorwaarden

De module `ActiveDirectory` (RSAT) moet geladen zijn en je account moet AD mogen lezen.

## Commando's

Leden van een groep, inclusief geneste leden:

```powershell safe
Get-ADGroupMember -Identity 'GG-Financien' -Recursive |
  Select-Object Name, SamAccountName, ObjectClass
```

Meerdere groepen naar een CSV:

```powershell change
$groepen = 'GG-Financien', 'GG-HR', 'GG-Directie'
$groepen | ForEach-Object {
  $g = $_
  Get-ADGroupMember -Identity $g -Recursive |
    Select-Object @{n='Groep';e={$g}}, Name, SamAccountName, ObjectClass
} | Export-Csv C:\Temp\groepsleden.csv -NoTypeInformation -Encoding UTF8
```

Groepen van een gebruiker:

```powershell safe
Get-ADPrincipalGroupMembership -Identity jjansen | Select-Object Name | Sort-Object Name
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Identity` | naam, DN, SID of GUID van de groep of gebruiker |
| `-Recursive` | ook leden van geneste groepen; die leden worden als losse objecten getoond |

## Voorbeelduitvoer

```text output
Name        SamAccountName ObjectClass
----        -------------- -----------
Jan Jansen  jjansen        user
Piet Peters ppeters        user
```

## Veelvoorkomende fouten

- `Unable to contact the server`: Active Directory Web Services op de domeincontroller is niet bereikbaar.
- `Cannot find an object with identity`: verkeerde naam of verkeerd domein; gebruik de `SamAccountName`.
- Zeer grote groepen kunnen een serverlimiet raken; controleer de documentatie en instelling van je domein.
- Leden via de primaire groep (meestal Domain Users) worden door `Get-ADGroupMember` niet als lid getoond.

## Controle achteraf

Vergelijk het aantal leden met het tabblad Leden in Active Directory-gebruikers en -computers.

> [!TIP] Zet de datum in de bestandsnaam. Een lidmaatschapsrapport is een momentopname.

> [!WAARSCHUWING] Het rapport bevat persoonsgegevens. Deel het alleen met wie het nodig heeft.
---
id: ad-lege-groepen-vinden-powershell
title: Lege AD-groepen vinden met PowerShell
category: automatisering
subcategory: Active Directory-recepten
description: Beveiligings- en distributiegroepen zonder leden opsporen met Get-ADGroup en de eigenschap Members, als voorbereiding op opschonen.
kind: script
platform: Windows Server met RSAT-module ActiveDirectory, PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, Active Directory]
tags: [lege groepen, empty groups, Get-ADGroup, Members, opschonen, cleanup, active directory, groepsbeheer, hygiene, memberOf]
wp: [P2-K1-W2, B1-K3-W1]
related: [ad-groepslidmaatschappen-exporteren-powershell, ad-gebruikers-groepen-powershell, powershell-ad-rapportage-script]
status: unverified
source: Microsoft Learn - Get-ADGroup | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-adgroup | unverified | niet live gecontroleerd
---
## Doel

Groepen zonder leden vinden. Lege groepen kunnen opgeruimd worden, maar sommige zijn bedoeld voor later of voor geneste rechten.

## Wanneer gebruik je dit?

- Periodiek opschonen van AD.
- Voor een migratie, om niet onnodig objecten mee te nemen.

## Commando's

Groepen zonder directe leden. De eigenschap `Members` bevat de directe leden:

```powershell safe
Get-ADGroup -Filter * -Properties Members, Description, whenCreated |
  Where-Object { $_.Members.Count -eq 0 } |
  Select-Object Name, GroupScope, GroupCategory, whenCreated, Description |
  Sort-Object Name
```

Alleen binnen een OU, met export:

```powershell change
Get-ADGroup -Filter * -SearchBase 'OU=Groepen,DC=contoso,DC=local' -Properties Members, Description |
  Where-Object { $_.Members.Count -eq 0 } |
  Select-Object Name, DistinguishedName, Description |
  Export-Csv C:\Temp\lege-groepen.csv -NoTypeInformation -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-SearchBase` | beperkt de zoekactie tot een OU (distinguished name) |
| `Members` | directe leden; een geneste groep telt als een lid |
| `GroupScope` | `DomainLocal`, `Global` of `Universal` |

## Voorbeelduitvoer

```text output
Name           GroupScope GroupCategory whenCreated
----           ---------- ------------- -----------
GG-Oud-Project Global     Security      14-03-2019 10:12:00
```

## Veelvoorkomende fouten

- Leden via de primaire groep (`primaryGroupID`) staan niet in `Members`; de groep lijkt dan leeg terwijl er wel gebruikers aan gekoppeld zijn.
- Een lege groep kan nog rechten hebben op bestanden, mailboxen of GPO's; verwijderen laat die rechten met een onbekende SID achter.
- `-Filter *` op een groot domein is traag; gebruik `-SearchBase`.

## Controle achteraf

Controleer een groep uit het rapport in Active Directory-gebruikers en -computers voordat je iets doet.

> [!WAARSCHUWING] Verwijder groepen niet automatisch. Verplaats ze eerst naar een quarantaine-OU, wacht een afgesproken periode en verwijder pas daarna. Controleer of de AD-prullenbak is ingeschakeld als dat beleid is.
---
id: ad-laatste-logon-lastlogondate-lastlogontimestamp
title: Laatste logon in AD: LastLogonDate, lastLogon en lastLogonTimestamp
category: automatisering
subcategory: Active Directory-recepten
description: Het verschil tussen LastLogonDate, lastLogonTimestamp en lastLogon uitgelegd, en hoe je veilig inactieve accounts rapporteert zonder valse conclusies.
kind: concept
platform: Windows Server met RSAT-module ActiveDirectory, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, Active Directory]
tags: [lastlogon, lastLogonTimestamp, LastLogonDate, inactieve accounts, stale accounts, replicatie, replication, Search-ADAccount, AccountInactive, active directory, FileTime]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-ad-rapportage-script, ad-lege-groepen-vinden-powershell, ad-gebruikers-groepen-powershell]
status: unverified
source: Microsoft Learn - Search-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount | unverified | niet live gecontroleerd
---
## Doel

Er zijn drie manieren om de laatste aanmelding te zien en ze betekenen niet hetzelfde. Wie dat niet weet, beoordeelt accounts verkeerd als inactief.

## Wanneer gebruik je dit?

- Je rapporteert verouderde accounts of computers.
- Een rapport en een collega zijn het oneens over wanneer iemand voor het laatst aanmeldde.

## Het verschil

| Eigenschap | Gedrag |
|---|---|
| `lastLogon` | wordt niet gerepliceerd; elke domeincontroller (DC) heeft een eigen waarde. Je moet alle DC's bevragen en de nieuwste nemen |
| `lastLogonTimestamp` | wordt gerepliceerd, maar bewust met vertraging: hij wordt alleen bijgewerkt als de vorige waarde ouder is dan een instelbare marge (standaard ongeveer 14 dagen). Hij kan dus dagen achterlopen |
| `LastLogonDate` | de PowerShell-eigenschap die `lastLogonTimestamp` als datum toont |

Conclusie: voor een rapport op inactiviteit van weken of maanden is `LastLogonDate` geschikt. Voor een exacte laatste aanmelding is `lastLogon` per DC nodig.

## Commando's

Gebruikers die langer dan 90 dagen niet zijn aangemeld (op basis van `LastLogonDate`):

```powershell safe
$grens = (Get-Date).AddDays(-90)
Get-ADUser -Filter 'Enabled -eq $true' -Properties LastLogonDate, whenCreated |
  Where-Object { $_.LastLogonDate -lt $grens -and $_.whenCreated -lt $grens } |
  Select-Object Name, SamAccountName, LastLogonDate | Sort-Object LastLogonDate
```

Via de ingebouwde cmdlet:

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly |
  Select-Object Name, SamAccountName, LastLogonDate
```

De exacte `lastLogon` per DC:

```powershell safe
Get-ADDomainController -Filter * | ForEach-Object {
  $dc = $_.HostName
  Get-ADUser -Identity jjansen -Server $dc -Properties lastLogon |
    Select-Object @{n='DC';e={$dc}}, @{n='LastLogon';e={[DateTime]::FromFileTime($_.lastLogon)}}
}
```

## Voorbeelduitvoer

```text output
Name        SamAccountName LastLogonDate
----        -------------- -------------
Oud Account oaccount       14-06-2026 09:12:30
```

## Veelvoorkomende fouten

- Nieuwe accounts die nooit zijn gebruikt hebben een lege waarde. Sluit ze uit met `whenCreated`.
- Serviceaccounts melden zich vaak niet interactief aan maar zijn wel in gebruik.
- `FromFileTime(0)` geeft een datum in 1601: het account heeft nooit aangemeld op die DC.

## Controle achteraf

Controleer een verdacht account op andere sporen: wachtwoordwijziging, gekoppelde services en taken.

> [!WAARSCHUWING] Schakel een account nooit uit op alleen deze gegevens. Verzamel eerst de lijst, laat de eigenaar bevestigen, schakel uit in plaats van te verwijderen en bewaar de lijst.
---
id: ad-bulk-wachtwoordreset-veilig-powershell
title: Bulk-wachtwoordreset in AD veilig uitvoeren met PowerShell
category: automatisering
subcategory: Active Directory-recepten
description: Wachtwoorden van een lijst accounts resetten met Set-ADAccountPassword, met -WhatIf, willekeurige wachtwoorden, wijzigen bij volgende aanmelding en zonder wachtwoorden in logbestanden.
kind: procedure
platform: Windows Server met RSAT-module ActiveDirectory, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, Active Directory]
tags: [wachtwoord reset, password reset, bulk, Set-ADAccountPassword, ChangePasswordAtLogon, WhatIf, SecureString, tijdelijk wachtwoord, active directory, incident, Set-ADUser]
wp: [P2-K1-W2, B1-K3-W1]
related: [ad-gebruikers-groepen-powershell, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, powershell-secrets-credentials]
status: unverified
source: Microsoft Learn - Set-ADAccountPassword | https://learn.microsoft.com/en-us/powershell/module/activedirectory/set-adaccountpassword | unverified | niet live gecontroleerd
---
## Doel

Na een datalek of een migratie kan het nodig zijn veel wachtwoorden tegelijk te resetten. Dit artikel toont een gecontroleerde werkwijze: eerst droogdraaien, dan uitvoeren, en nooit wachtwoorden in een logbestand.

## Wanneer gebruik je dit?

- Een groep accounts moet een nieuw tijdelijk wachtwoord krijgen.
- Na een incident met gelekte referenties.

> [!GEVAAR] Dit script wijzigt wachtwoorden van echte accounts. Test eerst met een testaccount in een testomgeving en werk alleen met schriftelijke opdracht van de eigenaar of het incidentteam.

## Procedure

1. Maak een invoerbestand `reset.csv` met een kolom `SamAccountName`.
2. Draai het script met `-WhatIf` en controleer de lijst.
3. Draai zonder `-WhatIf`.
4. Verstrek de tijdelijke wachtwoorden via een veilig kanaal (bijvoorbeeld direct aan de gebruiker of via de leidinggevende), niet per gewone e-mail.

## Commando's

Droogdraaien (Set-ADAccountPassword ondersteunt -WhatIf):

```powershell safe
Import-Csv C:\Temp\reset.csv | ForEach-Object {
  $nieuw = ConvertTo-SecureString 'Wordt-Niet-Gebruikt-1!' -AsPlainText -Force
  Set-ADAccountPassword -Identity $_.SamAccountName -Reset -NewPassword $nieuw -WhatIf
}
```

Uitvoeren met een uniek willekeurig wachtwoord per account en dwingen tot wijzigen bij de eerstvolgende aanmelding:

```powershell danger admin
function New-TijdelijkWachtwoord {
  $tekens = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!#%'.ToCharArray()
  $bytes = New-Object byte[] 16
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  -join ($bytes | ForEach-Object { $tekens[$_ % $tekens.Length] })
}
$uitvoer = foreach ($rij in Import-Csv C:\Temp\reset.csv) {
  try {
    $pw = New-TijdelijkWachtwoord
    $sec = ConvertTo-SecureString $pw -AsPlainText -Force
    Set-ADAccountPassword -Identity $rij.SamAccountName -Reset -NewPassword $sec -ErrorAction Stop
    Set-ADUser -Identity $rij.SamAccountName -ChangePasswordAtLogon $true -ErrorAction Stop
    [pscustomobject]@{ Account = $rij.SamAccountName; Wachtwoord = $pw; Status = 'OK' }
  } catch {
    [pscustomobject]@{ Account = $rij.SamAccountName; Wachtwoord = ''; Status = "FOUT: $($_.Exception.Message)" }
  }
}
$uitvoer | Format-Table -AutoSize
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Reset` | stelt een nieuw wachtwoord in zonder het oude te kennen; vereist het recht Reset Password |
| `-NewPassword` | het nieuwe wachtwoord als SecureString |
| `-ChangePasswordAtLogon` | forceert wijzigen bij de volgende aanmelding |
| `-WhatIf` | toont wat er zou gebeuren zonder te wijzigen |

## Voorbeelduitvoer

```text output
What if: Performing the operation "Set-ADAccountPassword" on target "CN=Jan Jansen,OU=Gebruikers,DC=contoso,DC=local".
```

## Veelvoorkomende fouten

- `The password does not meet the length, complexity, or history requirement of the domain`: het gegenereerde wachtwoord voldoet niet aan het domeinbeleid; pas de functie aan.
- `Insufficient access rights`: je account mag deze OU niet resetten.
- Beschermde accounts (beheerders) hebben vaak extra beperkingen.

## Controle achteraf

Controleer per account `Get-ADUser -Properties PasswordLastSet, PasswordExpired`.

> [!WAARSCHUWING] Schrijf de tijdelijke wachtwoorden niet naar een logbestand en gebruik geen Transcript tijdens deze stap, want die legt de uitvoer vast. Toon ze alleen op het scherm of bewaar ze versleuteld.

> [!LET OP] Een reset logt gebruikers uit op andere apparaten niet altijd direct uit. Bestaande sessies en tokens kunnen blijven werken; volg het incidentproces.
---
id: powershell-retry-met-backoff
title: Retry met backoff in PowerShell
category: automatisering
subcategory: PowerShell-patronen
description: Een herbruikbare functie die een scriptblock bij een tijdelijke fout een beperkt aantal keren opnieuw probeert met oplopende wachttijd.
kind: script
platform: PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [retry, backoff, exponential backoff, herhalen, tijdelijke fout, transient, Start-Sleep, try catch, betrouwbaarheid, resilience, throttling]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-foutafhandeling-try-catch, powershell-rest-json, python-http-retries-timeouts]
status: unverified
source: PowerShell documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd
---
## Doel

Netwerkaanroepen en API's falen soms kort. Een beperkte herhaling met toenemende wachttijd maakt een script robuuster, zonder een storing eindeloos te herhalen.

## Wanneer gebruik je dit?

- Een REST-aanroep geeft af en toe een tijdelijke fout.
- Een bestand of share is kortstondig vergrendeld.
- Niet bij fouten die niet verdwijnen, zoals een verkeerd wachtwoord.

## Commando's

Functie met een maximum aantal pogingen en verdubbelende wachttijd:

```powershell safe
function Invoke-WithRetry {
  param(
    [Parameter(Mandatory)][scriptblock]$ScriptBlock,
    [ValidateRange(1,10)][int]$MaxAttempts = 4,
    [ValidateRange(1,300)][int]$InitialDelaySeconds = 2
  )
  $delay = $InitialDelaySeconds
  for ($i = 1; $i -le $MaxAttempts; $i++) {
    try {
      return & $ScriptBlock
    } catch {
      if ($i -eq $MaxAttempts) { throw }
      Write-Warning "Poging $i van $MaxAttempts mislukt: $($_.Exception.Message). Wacht $delay s."
      Start-Sleep -Seconds $delay
      $delay = [math]::Min($delay * 2, 60)
    }
  }
}
```

Gebruik:

```powershell change
Invoke-WithRetry -MaxAttempts 5 -ScriptBlock {
  Invoke-RestMethod -Uri 'https://api.example.com/v1/status' -TimeoutSec 15 -ErrorAction Stop
}
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-MaxAttempts` | totaal aantal pogingen, begrensd door `ValidateRange` |
| `-InitialDelaySeconds` | eerste wachttijd; wordt na elke mislukking verdubbeld tot maximaal 60 s |

## Veelvoorkomende fouten

- Niet-beëindigende fouten worden niet opgevangen: gebruik `-ErrorAction Stop` in het scriptblock.
- Herhalen van een niet-idempotente actie (bijvoorbeeld een betaling aanmaken) kan dubbel werk geven; gebruik alleen herhaling voor veilig herhaalbare acties.
- Veel scripts die tegelijk herhalen veroorzaken piekbelasting; voeg willekeurige variatie toe (jitter) als dat speelt.

## Controle achteraf

Test met een scriptblock dat de eerste twee keer faalt en daarna slaagt, en controleer dat de waarschuwingen verschijnen.

> [!TIP] Herhaal alleen voor fouten die tijdelijk zijn (time-out, 429, 503). Een 401 of 404 verdwijnt niet door wachten.
---
id: powershell-timeout-op-opdrachten-start-job
title: Een time-out afdwingen op lang lopende PowerShell-opdrachten
category: automatisering
subcategory: PowerShell-patronen
description: Een opdracht die kan blijven hangen begrenzen met Start-Job en Wait-Job -Timeout, en welke cmdlets zelf een timeout-parameter hebben.
kind: script
platform: PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [timeout, time-out, Start-Job, Wait-Job, Receive-Job, Stop-Job, hangt, hang, TimeoutSec, OperationTimeoutSec, begrenzen, achtergrondtaak]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-jobs-threadjob-runspaces-concept, powershell-retry-met-backoff, powershell-foutafhandeling-try-catch]
status: unverified
source: Microsoft Learn - Wait-Job | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/wait-job | unverified | niet live gecontroleerd
---
## Doel

Een script dat blijft wachten op een niet-reagerende server of een vastgelopen opdracht blokkeert de hele planning. Een timeout zorgt dat het script door kan met een melding.

## Wanneer gebruik je dit?

- Je roept een externe opdracht of een niet-reagerend systeem aan.
- Een geplande taak mag maar beperkt lang lopen.

## Eerst: kijk of de cmdlet zelf een timeout heeft

- `Invoke-WebRequest` en `Invoke-RestMethod`: `-TimeoutSec`.
- `New-PSSession` en `Invoke-Command`: via `New-PSSessionOption` met `-OpenTimeout` en `-OperationTimeout` (milliseconden).
- `Test-Connection`: `-Count` beperkt het aantal pogingen.

## Commando's

Algemeen patroon met een achtergrondtaak:

```powershell change
$job = Start-Job -ScriptBlock { Start-Sleep -Seconds 120; 'klaar' }
if (Wait-Job -Job $job -Timeout 30) {
  Receive-Job -Job $job
} else {
  Write-Warning 'Time-out na 30 seconden, taak wordt gestopt.'
  Stop-Job -Job $job
}
Remove-Job -Job $job -Force
```

Remoting met sessie-opties:

```powershell safe
$opt = New-PSSessionOption -OpenTimeout 10000 -OperationTimeout 30000
Invoke-Command -ComputerName SRV01 -SessionOption $opt -ScriptBlock { Get-Date }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Wait-Job -Timeout` | seconden wachten; geeft niets terug als de taak dan nog loopt |
| `Stop-Job` | stopt de taak |
| `-OpenTimeout`, `-OperationTimeout` | milliseconden voor opbouwen en uitvoeren van de remotingsessie |

## Veelvoorkomende fouten

- Een taak zonder `Stop-Job` en `Remove-Job` blijft in de sessie staan.
- Een job draait in een apart proces: variabelen uit het script zijn er niet. Geef ze mee met `-ArgumentList`.
- `Stop-Job` stopt de PowerShell-taak; een gestart extern proces kan blijven draaien.

## Controle achteraf

Controleer met `Get-Job` dat er geen blijvende taken zijn en met `Get-Process` dat er geen blijvend extern proces overblijft.

> [!LET OP] Een time-out is geen oplossing voor een structureel trage service. Meld de timeout in het log zodat je het patroon ziet.
---
id: powershell-config-json-psd1-scripts
title: Scriptinstellingen buiten de code houden met JSON en PSD1
category: automatisering
subcategory: PowerShell-patronen
description: Instellingen zoals paden, servers en drempelwaarden uit een JSON- of PSD1-bestand lezen met ConvertFrom-Json en Import-PowerShellDataFile, zonder secrets in het bestand.
kind: script
platform: PowerShell 5.1 en 7
difficulty: gemiddeld
tech: [PowerShell, JSON]
tags: [configuratie, config, settings, JSON, PSD1, Import-PowerShellDataFile, ConvertFrom-Json, hardcoded, scriptparameters, omgeving, test productie]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-csv-json-xml-verwerken, powershell-secrets-credentials, powershell-advanced-functions-parameters-pipeline]
status: unverified
source: Microsoft Learn - Import-PowerShellDataFile | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-powershelldatafile | unverified | niet live gecontroleerd
---
## Doel

Paden, servernamen en drempels horen niet hardcoded in de code. Met een configuratiebestand pas je een script aan zonder de code te wijzigen en kun je test en productie scheiden.

## Wanneer gebruik je dit?

- Hetzelfde script draait op meerdere omgevingen.
- Niet-programmeurs moeten een drempel of een lijst aanpassen.

## Commando's

JSON-bestand `config.json`:

```json
{
  "LogPath": "D:\\Logs\\script.log",
  "Servers": ["SRV01", "SRV02"],
  "DrempelVrijePercentage": 15
}
```

Inlezen:

```powershell safe
$cfg = Get-Content -Path "$PSScriptRoot\config.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$cfg.Servers
$cfg.DrempelVrijePercentage
```

PSD1 (PowerShell-datafile) `config.psd1`, bevat alleen data, geen uitvoerbare code:

```text
@{
  LogPath = 'D:\Logs\script.log'
  Servers = @('SRV01', 'SRV02')
  DrempelVrijePercentage = 15
}
```

```powershell safe
$cfg = Import-PowerShellDataFile -Path "$PSScriptRoot\config.psd1"
$cfg.Servers
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-Raw` | leest het hele bestand als een string, nodig voor `ConvertFrom-Json` |
| `$PSScriptRoot` | map van het huidige script; maakt het script locatie-onafhankelijk |
| `Import-PowerShellDataFile` | leest een PSD1 veilig zonder code uit te voeren; vanaf PowerShell 5.0 |

## Veelvoorkomende fouten

- Backslashes in JSON moeten verdubbeld zijn (`\\`).
- Een ontbrekende of foute sleutel geeft `$null`; valideer na het lezen dat verplichte velden bestaan.
- `$PSScriptRoot` is leeg als je regels in de console plakt; het werkt alleen in een scriptbestand.

## Controle achteraf

Laat het script bij het opstarten de gebruikte configuratie loggen (zonder geheimen) en stop met een duidelijke fout als een verplicht veld ontbreekt.

> [!WAARSCHUWING] Zet geen wachtwoorden of tokens in het configuratiebestand. Gebruik SecretManagement of een kluis en bewaar in het bestand alleen de naam van het geheim.
---
id: powershell-enkele-instantie-mutex-lock
title: Voorkomen dat een PowerShell-script dubbel draait met een mutex of lockbestand
category: automatisering
subcategory: PowerShell-patronen
description: Zorgen dat van een geplande taak maar een instantie tegelijk draait, met een benoemde mutex of een lockbestand, en hoe je het slot altijd weer vrijgeeft.
kind: script
platform: Windows, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [mutex, lock, lockbestand, single instance, dubbel draaien, overlap, geplande taak, concurrency, Threading.Mutex, race condition, FileShare]
wp: [P2-K1-W2, P2-K1-W3]
related: [geplande-taak-powershell, windows-taakplanner-troubleshooting, bash-flock-lockbestand-enkele-instantie]
status: unverified
source: .NET documentatie - System.Threading.Mutex | https://learn.microsoft.com/en-us/dotnet/api/system.threading.mutex | unverified | niet live gecontroleerd
---
## Doel

Een geplande taak die langer duurt dan het interval kan met zichzelf overlappen. Twee instanties die dezelfde bestanden bewerken geven fouten of corrupte data. Een slot voorkomt dat.

## Wanneer gebruik je dit?

- Back-up-, synchronisatie- of opruimscripts met een kort interval.
- Scripts die een gedeelde bron wijzigen.

> [!INFO] De Taakplanner kent ook de instelling om geen nieuwe instantie te starten als de taak al loopt. Gebruik die als de enige reden voor het slot een geplande taak is; een mutex helpt ook bij handmatige starts.

## Commando's

Benoemde mutex, systeembreed (`Global\`):

```powershell change
$mutex = New-Object System.Threading.Mutex($false, 'Global\Contoso-Backup-Script')
$heeftSlot = $false
try {
  $heeftSlot = $mutex.WaitOne(0)
  if (-not $heeftSlot) {
    Write-Warning 'Het script draait al. Stoppen.'
    return
  }
  # --- eigenlijke werk ---
  Start-Sleep -Seconds 5
} finally {
  if ($heeftSlot) { $mutex.ReleaseMutex() }
  $mutex.Dispose()
}
```

Eenvoudig alternatief met een lockbestand dat exclusief wordt geopend (het slot verdwijnt als het proces stopt):

```powershell change
$lock = "$env:ProgramData\Contoso\backup.lock"
New-Item -ItemType Directory -Path (Split-Path $lock) -Force | Out-Null
try {
  $fs = [System.IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', 'None')
} catch {
  Write-Warning 'Lock bezet: een andere instantie draait. Stoppen.'
  return
}
try {
  # --- eigenlijke werk ---
} finally {
  $fs.Dispose()
}
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `WaitOne(0)` | probeert het slot direct te pakken en wacht niet |
| `Global\` | naam geldt voor alle sessies op de computer |
| `FileShare None` | niemand anders mag het bestand tegelijk openen |

## Veelvoorkomende fouten

- `ReleaseMutex` mag alleen worden aangeroepen door de thread die het slot bezit; roep het niet aan als `WaitOne` niet slaagde (daarom `$heeftSlot`).
- Een lockbestand dat alleen wordt aangemaakt maar niet exclusief geopend, blijft na een crash achter en blokkeert het script voor altijd.
- Een mutex werkt per computer, niet over meerdere servers heen.

## Controle achteraf

Start het script twee keer tegelijk en controleer dat de tweede het bericht toont en stopt.

> [!TIP] Log de start en het einde, zodat je ziet dat de instanties elkaar niet overlappen.
---
id: powershell-jobs-threadjob-runspaces-concept
title: PowerShell parallel werken: Start-Job, ThreadJob, runspaces en -Parallel vergeleken
category: automatisering
subcategory: PowerShell-patronen
description: Conceptueel overzicht van de opties om in PowerShell dingen tegelijk te doen en wanneer je welke kiest, met een eenvoudig Start-Job-voorbeeld.
kind: concept
platform: PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell]
tags: [parallel, Start-Job, Start-ThreadJob, runspace, runspace pool, ForEach-Object -Parallel, achtergrondtaak, concurrency, snelheid, jobs, threads, Invoke-Command]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-parallel-throttlelimiet, powershell-timeout-op-opdrachten-start-job, powershell-remoting-invoke-command]
status: unverified
source: Microsoft Learn - about_Jobs | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_jobs | unverified | niet live gecontroleerd
---
## Doel

Weten welke techniek past als een script veel computers of bestanden moet verwerken en een lus te traag is. Dit artikel is een keuzehulp; het begrenzen van het aantal threads staat in het artikel over ThrottleLimit.

## Overzicht

| Techniek | Beschikbaar | Eigenschappen |
|---|---|---|
| `Start-Job` | 5.1 en 7 | draait in een apart proces; zwaar maar gescheiden; gegevens worden geserialiseerd |
| `Start-ThreadJob` | module ThreadJob (meegeleverd met 7, voor 5.1 te installeren) | draait in een thread; lichter dan een job |
| `ForEach-Object -Parallel` | alleen PowerShell 7 | eenvoudigste syntaxis voor lijsten; variabelen uit het script gebruik je met `$using:` |
| Runspace en runspace pool | 5.1 en 7 | .NET-niveau; het snelst maar de meeste code |
| `Invoke-Command -ComputerName a,b,c` | 5.1 en 7 | parallel naar meerdere computers (standaard tot 32 tegelijk, instelbaar met `-ThrottleLimit`) |

## Wanneer gebruik je wat?

- Veel computers benaderen: `Invoke-Command` met een lijst.
- Veel items lokaal verwerken in PowerShell 7: `-Parallel`.
- PowerShell 5.1 en geen extra module: `Start-Job`.
- Zeer veel kleine taken waar de overhead telt: runspace pool.

## Commando's

Eenvoudig voorbeeld met jobs:

```powershell change
$jobs = 'SRV01', 'SRV02', 'SRV03' | ForEach-Object {
  Start-Job -ArgumentList $_ -ScriptBlock {
    param($naam)
    [pscustomobject]@{ Server = $naam; Bereikbaar = Test-Connection -ComputerName $naam -Count 1 -Quiet }
  }
}
$jobs | Wait-Job -Timeout 60 | Out-Null
$jobs | Receive-Job
$jobs | Remove-Job -Force
```

PowerShell 7:

```powershell safe
'SRV01', 'SRV02', 'SRV03' | ForEach-Object -Parallel {
  [pscustomobject]@{ Server = $_; Bereikbaar = Test-Connection -TargetName $_ -Count 1 -Quiet }
} -ThrottleLimit 5
```

## Veelvoorkomende fouten

- Resultaatvolgorde is niet gelijk aan invoervolgorde bij parallel werk.
- Variabelen uit het hoofdscript zijn niet beschikbaar in een job of thread zonder `-ArgumentList` of `$using:`.
- Gedeelde variabelen bewerken vanuit meerdere threads geeft race conditions.
- Zonder limiet kan veel parallel werk de bron (bijvoorbeeld een API) overbelasten.

## Controle achteraf

Vergelijk de tijd met een gewone lus op een kleine lijst en controleer dat de aantallen resultaten kloppen.

> [!LET OP] Parallel is sneller maar moeilijker te debuggen. Begin met een gewone lus en maak pas parallel als de duur echt een probleem is.
---
id: bash-flock-lockbestand-enkele-instantie
title: Bash-script met flock: maar een instantie tegelijk
category: automatisering
subcategory: Bash-patronen
description: Voorkomen dat een cron-taak of Bash-script dubbel draait met flock, in drie varianten, en wat er bij een crash met het slot gebeurt.
kind: script
platform: Linux (util-linux), Bash
difficulty: gemiddeld
tech: [Bash, Linux, cron]
tags: [flock, lockbestand, lockfile, single instance, cron overlap, dubbel draaien, util-linux, concurrency, run-one, exclusief, exit code, bash]
wp: [P2-K1-W2, P2-K1-W3]
related: [bash-scriptbasis, bash-backup-cron, bash-script-signalen-opruimen-trap, powershell-enkele-instantie-mutex-lock]
status: unverified
source: Linux man-page flock(1) | https://man7.org/linux/man-pages/man1/flock.1.html | unverified | niet live gecontroleerd
---
## Doel

Een cron-taak die langer duurt dan het interval overlapt met zichzelf. `flock` legt een kernelslot op een bestand; als het proces stopt, ook bij een crash, verdwijnt het slot vanzelf. Dat is betrouwbaarder dan een lockbestand dat je zelf aanmaakt en weghaalt.

## Wanneer gebruik je dit?

- Back-up-, sync- of rapportagescripts in cron.
- Elk script dat een gedeelde bron wijzigt.

## Commando's

Variant 1: het hele commando in een slot, direct stoppen als het bezet is (`-n`):

```bash change
flock -n /var/lock/mijn-backup.lock /usr/local/bin/backup.sh || echo "Al bezig, overgeslagen"
```

Variant 2: in cron, met een eigen exitcode bij een bezet slot:

```bash change
*/5 * * * * flock -n -E 100 /var/lock/sync.lock /usr/local/bin/sync.sh >> /var/log/sync.log 2>&1
```

Variant 3: in het script zelf (bestandsdescriptor 9 vasthouden zolang het script loopt):

```bash change
#!/usr/bin/env bash
set -euo pipefail
exec 9>/var/lock/mijn-script.lock
if ! flock -n 9; then
  echo "$(date '+%F %T') Script draait al, stoppen" >&2
  exit 1
fi
# --- eigenlijke werk ---
sleep 10
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-n` (`--nonblock`) | niet wachten; faalt direct als het slot bezet is |
| `-w <seconden>` | maximaal zo lang wachten op het slot |
| `-E <code>` | exitcode bij een bezet slot (in plaats van 1) zodat je dit kunt onderscheiden van een fout van het script |
| `9>` | opent het lockbestand op bestandsdescriptor 9 |

## Voorbeelduitvoer

```text output
2026-12-01 10:05:00 Script draait al, stoppen
```

## Veelvoorkomende fouten

- Het lockbestand staat in een map zonder schrijfrechten voor de gebruiker van de cron-taak; gebruik een map die die gebruiker mag schrijven (bijvoorbeeld onder `/var/lock` of `/run/user/<uid>`), en test dat.
- Het slot geldt per bestand: twee scripts met verschillende lockbestanden sluiten elkaar niet uit.
- Op een NFS-share kan bestandsvergrendeling onbetrouwbaar zijn; gebruik een lokaal pad.
- Het lockbestand zelf verwijderen is niet nodig en kan juist een race veroorzaken.

## Controle achteraf

Start het script in twee terminals tegelijk en controleer dat de tweede meldt dat het al draait. Controleer met `echo $?` de exitcode.

> [!TIP] Log altijd dat de run is overgeslagen. Als dat vaak gebeurt, duurt de taak te lang voor het interval.
---
id: bash-logfunctie-syslog-mail-alert-bij-fout
title: Bash-logfunctie, logger en een melding bij een fout
category: automatisering
subcategory: Bash-patronen
description: Een herbruikbare logfunctie met tijdstempel en niveau, schrijven naar syslog met logger, en een foutmelding versturen via een ERR-trap.
kind: script
platform: Linux, Bash 4 en hoger
difficulty: gemiddeld
tech: [Bash, Linux, syslog]
tags: [bash logging, logfunctie, logger, syslog, journald, ERR trap, melding, alert, e-mail, mail, mailx, tee, tijdstempel, exitcode]
wp: [P2-K1-W2, P2-K1-W3]
related: [bash-scriptbasis, bash-script-signalen-opruimen-trap, exitcodes-foutafhandeling, bash-backup-cron]
status: unverified
source: Linux man-page logger(1) | https://man7.org/linux/man-pages/man1/logger.1.html | unverified | niet live gecontroleerd
---
## Doel

Een script dat 's nachts draait moet vertellen wat het deed en laten weten wanneer het faalt. Dit artikel geeft een klein logpatroon en een foutmelding.

## Wanneer gebruik je dit?

- Elk cron-script dat je niet dagelijks bekijkt.
- Je wilt de uitvoer terugvinden in syslog of journald.

## Commando's

Logfunctie met tijdstempel, niveau en uitvoer naar scherm, bestand en syslog:

```bash change
#!/usr/bin/env bash
set -Eeuo pipefail
LOGFILE=/var/log/mijn-script.log

log() {
  local level=$1; shift
  local msg
  msg="$(date '+%F %T') [$level] $*"
  echo "$msg" | tee -a "$LOGFILE" >&2
  logger -t mijn-script -p "user.${level,,}" -- "$*" 2>/dev/null || true
}
```

De niveaus `info`, `warning` en `err` zijn geldige syslog-prioriteiten voor `logger -p`. Gebruik daarom bij de aanroep `log info`, `log warning` of `log err`.

Foutmelding via een ERR-trap, met mail als het mailcommando beschikbaar is:

```bash change
on_error() {
  local code=$? line=$1
  log err "Script mislukt op regel $line met exitcode $code"
  if command -v mail >/dev/null 2>&1; then
    echo "Script mislukt op $(hostname): regel $line, exitcode $code" \
      | mail -s "FOUT mijn-script op $(hostname)" beheer@example.com
  fi
}
trap 'on_error $LINENO' ERR

log info "Start"
false   # voorbeeld van een fout
log info "Klaar"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `set -E` | zorgt dat de ERR-trap ook in functies werkt |
| `tee -a` | schrijft naar het logbestand en laat de tekst op het scherm staan |
| `logger -t` | geeft een tag mee in syslog |
| `${level,,}` | zet de tekst om naar kleine letters (Bash 4) |

## Voorbeelduitvoer

```text output
2026-12-01 02:00:01 [info] Start
2026-12-01 02:00:01 [err] Script mislukt op regel 24 met exitcode 1
```

## Veelvoorkomende fouten

- `mail: command not found`: het pakket met het mailcommando is niet geinstalleerd of er is geen werkende uitgaande mail op de server.
- Geen schrijfrechten op `/var/log/mijn-script.log`: draai als de juiste gebruiker of kies een ander pad.
- Geen logrotatie: laat het log roteren met `logrotate`.
- De mail zelf kan stilletjes mislukken; test de route en controleer met een bewuste fout.

> [!VERIFIEER] Welk mailcommando beschikbaar is (`mail`, `mailx`, `sendmail`) en hoe de uitgaande mail is geconfigureerd verschilt per distributie en omgeving. Test dit op de doelserver.

## Controle achteraf

Bekijk het log met `tail` en syslog met `journalctl -t mijn-script` (op systemen met journald). Forceer een fout en controleer dat de melding aankomt.

> [!WAARSCHUWING] Log nooit wachtwoorden of tokens. Houd er rekening mee dat een foutmelding vertrouwelijke paden of namen kan bevatten.
---
id: bash-locatie-onafhankelijk-idempotent-script
title: Bash-scripts die overal werken en herhaald veilig draaien
category: automatisering
subcategory: Bash-patronen
description: Het script-pad bepalen zodat het niet uitmaakt vanuit welke map je start, controles op vereisten en idempotente stappen die meermaals kunnen draaien zonder schade.
kind: concept
platform: Linux, Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [idempotent, idempotentie, BASH_SOURCE, dirname, scriptmap, relatief pad, mkdir -p, ln -sfn, grep -q, locatie onafhankelijk, cron, werkmap, pwd]
wp: [P2-K1-W2, P2-K1-W3]
related: [veilig-scripten-checklist-idempotentie, bash-scriptbasis, bash-flock-lockbestand-enkele-instantie]
status: unverified
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd
---
## Doel

Een script dat alleen werkt vanuit een bepaalde map, of dat bij een tweede run dubbele regels toevoegt, is een bron van storingen. Dit artikel laat twee gewoonten zien: het pad niet aannemen, en elke stap herhaalbaar maken.

## Wanneer gebruik je dit?

- Het script draait via cron, waar de huidige map niet de scriptmap is.
- Het script wordt vaker gestart, bijvoorbeeld bij elke uitrol.

## Locatie-onafhankelijk

```bash safe
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib/functies.sh"
CONFIG="$SCRIPT_DIR/config.env"
```

`BASH_SOURCE[0]` is het pad van het script zelf, ook als het via een andere map of een symlink wordt gestart (bij een symlink wijst het pad naar de link; gebruik `readlink -f` als je de doelmap nodig hebt).

## Idempotente stappen

Een stap is idempotent als hij twee keer uitvoeren hetzelfde resultaat geeft als een keer.

```bash change
# map aanmaken: geen fout als hij bestaat
mkdir -p /srv/data/rapporten

# regel alleen toevoegen als hij nog niet bestaat
grep -qxF 'vm.swappiness=10' /etc/sysctl.d/99-eigen.conf 2>/dev/null \
  || echo 'vm.swappiness=10' >> /etc/sysctl.d/99-eigen.conf

# symlink vervangen zonder fout als hij al bestaat
ln -sfn /opt/app/releases/2026-12-01 /opt/app/current
```

Controle op vereisten aan het begin:

```bash safe
for cmd in curl jq tar; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Vereist commando ontbreekt: $cmd" >&2; exit 2; }
done
[[ $EUID -eq 0 ]] || { echo "Dit script vereist root" >&2; exit 3; }
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `grep -qxF` | `-q` stil, `-x` hele regel, `-F` letterlijke tekst |
| `mkdir -p` | maakt ook bovenliggende mappen; geen fout als de map bestaat |
| `ln -sfn` | `-f` vervangt, `-n` behandelt een bestaande link naar een map als bestand |

## Veelvoorkomende fouten

- Een relatief pad in cron wijst naar de thuismap van de gebruiker, niet naar de scriptmap.
- Spaties in paden breken ongequote variabelen; zet variabelen tussen dubbele aanhalingstekens.
- `>>` voegt bij elke run opnieuw toe; combineer het altijd met een controle zoals `grep -q`.
- Een `source` van een bestand dat door anderen te schrijven is, is een beveiligingsrisico.

## Controle achteraf

Draai het script twee keer na elkaar en vergelijk de toestand (bijvoorbeeld met `diff` op het configuratiebestand): na de tweede keer mag er niets zijn gewijzigd.

> [!TIP] Voor een proefrun: bouw een `--dry-run`-optie in die alleen meldt wat er zou gebeuren.
---
id: python-configparser-omgevingsvariabelen-instellingen
title: Instellingen in Python-scripts: configparser en omgevingsvariabelen
category: automatisering
subcategory: Python-patronen
description: Instellingen uit een INI-bestand lezen met configparser, geheimen uit omgevingsvariabelen halen en het verschil met een .env-bestand.
kind: script
platform: Python 3.8 en hoger, Windows en Linux
difficulty: gemiddeld
tech: [Python]
tags: [configparser, ini, omgevingsvariabelen, environment variables, os.environ, .env, python-dotenv, instellingen, secrets, configuratie, os.getenv, 12-factor]
wp: [P2-K1-W2, P2-K1-W3]
related: [python-systeembeheer, python-venv-pip-requests-json, powershell-config-json-psd1-scripts]
status: unverified
source: Python documentatie - configparser | https://docs.python.org/3/library/configparser.html | unverified | niet live gecontroleerd
---
## Doel

Paden, servernamen en drempels horen niet in de code, en geheimen horen helemaal niet in een bestand dat in versiebeheer terechtkomt. Python heeft daar `configparser` en `os.environ` voor in de standaardbibliotheek.

## Wanneer gebruik je dit?

- Een script moet op test en productie met andere waarden draaien.
- Een script heeft een API-token nodig.

## Commando's

Configuratiebestand `config.ini`:

```ini
[algemeen]
logpad = /var/log/rapport.log
drempel_procent = 15

[api]
basis_url = https://api.example.com/v1
```

Inlezen, met controle en omgevingsvariabele voor het geheim:

```python safe
import os
import sys
from configparser import ConfigParser
from pathlib import Path

pad = Path(__file__).with_name("config.ini")
cfg = ConfigParser()
if not cfg.read(pad, encoding="utf-8"):
    sys.exit(f"Configuratiebestand niet gevonden: {pad}")

logpad = cfg.get("algemeen", "logpad")
drempel = cfg.getint("algemeen", "drempel_procent", fallback=10)
basis_url = cfg["api"]["basis_url"]

token = os.environ.get("API_TOKEN")
if not token:
    sys.exit("Omgevingsvariabele API_TOKEN ontbreekt")
```

Variabele instellen voor een run (Linux en PowerShell):

```bash change
API_TOKEN='vul-hier-het-token' python3 rapport.py
```

```powershell change
$env:API_TOKEN = 'vul-hier-het-token'; python .\rapport.py
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `cfg.read(pad)` | geeft de lijst gelezen bestanden terug; leeg als het bestand niet bestaat |
| `getint`, `getboolean`, `getfloat` | converteren naar het juiste type |
| `fallback` | standaardwaarde als de sleutel ontbreekt |
| `os.environ.get` | geeft `None` als de variabele niet bestaat |

## Over .env-bestanden

Een `.env`-bestand (regels `NAAM=waarde`) wordt niet door de standaardbibliotheek gelezen. De bekende bibliotheek daarvoor is `python-dotenv`, een externe module die je met pip installeert. Zet `.env` in `.gitignore`.

## Veelvoorkomende fouten

- `NoSectionError` of `NoOptionError`: sectie of sleutel ontbreekt; gebruik `fallback` of controleer het bestand.
- `configparser` behandelt sleutels standaard niet hoofdlettergevoelig, waarden wel.
- Procentekens in waarden kunnen door interpolatie een fout geven; gebruik `ConfigParser(interpolation=None)` als je letterlijke `%` nodig hebt.
- Het token in de commandoregel staat in de shellgeschiedenis; gebruik liever een kluis of een bestand met beperkte rechten.

## Controle achteraf

Draai het script zonder de variabele en controleer dat het met een duidelijke melding stopt in plaats van met een traceback.

> [!WAARSCHUWING] Commit nooit een bestand met echte geheimen. Beperk bestandsrechten (`chmod 600` op Linux) op bestanden met geheimen.
---
id: python-csv-json-rapportage-bestanden
title: Python-rapportage naar CSV en JSON schrijven
category: automatisering
subcategory: Python-patronen
description: Resultaten van een beheerscript als CSV (csv.DictWriter) en JSON (json.dump) wegschrijven met de juiste codering, atomair en met een tijdstempel in de bestandsnaam.
kind: script
platform: Python 3.8 en hoger, Windows en Linux
difficulty: gemiddeld
tech: [Python, CSV, JSON]
tags: [python csv, DictWriter, json.dump, rapport, export, utf-8, utf-8-sig, newline, atomair schrijven, tijdstempel, pathlib, Excel, rapportage]
wp: [P2-K1-W2, P2-K1-W3]
related: [python-systeembeheer, powershell-csv-json-xml-verwerken, python-systeembeheerscript-argparse-logging-psutil]
status: unverified
source: Python documentatie - csv | https://docs.python.org/3/library/csv.html | unverified | niet live gecontroleerd
---
## Doel

Een beheerscript levert pas waarde als het resultaat leesbaar wordt bewaard: CSV voor Excel en mensen, JSON voor andere programma's.

## Wanneer gebruik je dit?

- Een inventaris- of controlescript moet zijn uitkomst opslaan.
- Een volgend script of dashboard leest het resultaat in.

## Commando's

```python change
import csv
import json
import os
import tempfile
from datetime import datetime
from pathlib import Path

rijen = [
    {"server": "SRV01", "vrij_procent": 22.5, "status": "OK"},
    {"server": "SRV02", "vrij_procent": 8.1, "status": "LAAG"},
]

uitmap = Path("rapporten")
uitmap.mkdir(parents=True, exist_ok=True)
stempel = datetime.now().strftime("%Y%m%d-%H%M")

# CSV: utf-8-sig zodat Excel de codering herkent; newline="" voorkomt lege regels op Windows
csv_pad = uitmap / f"schijfruimte-{stempel}.csv"
with open(csv_pad, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["server", "vrij_procent", "status"], delimiter=";")
    w.writeheader()
    w.writerows(rijen)

# JSON atomair: eerst naar een tijdelijk bestand in dezelfde map, dan hernoemen
json_pad = uitmap / "laatste.json"
fd, tmp = tempfile.mkstemp(dir=uitmap, suffix=".tmp")
with os.fdopen(fd, "w", encoding="utf-8") as f:
    json.dump({"gegenereerd": stempel, "rijen": rijen}, f, ensure_ascii=False, indent=2)
os.replace(tmp, json_pad)
```

Terugdoen/lezen:

```python safe
import csv, json
with open("rapporten/laatste.json", encoding="utf-8") as f:
    data = json.load(f)
print(len(data["rijen"]), "rijen")
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `newline=""` | verplicht bij `csv` om dubbele regeleinden op Windows te voorkomen |
| `delimiter=";"` | Nederlandse Excel verwacht vaak een puntkomma |
| `encoding="utf-8-sig"` | UTF-8 met BOM; Excel herkent dan accenten |
| `ensure_ascii=False` | laat Nederlandse tekens leesbaar in JSON |
| `os.replace` | vervangt het doelbestand in een stap, zodat lezers nooit een half bestand zien |

## Voorbeelduitvoer

```text output
2 rijen
```

## Veelvoorkomende fouten

- `ValueError: dict contains fields not in fieldnames`: een rij heeft een sleutel die niet in `fieldnames` staat.
- Excel toont alles in een kolom: het scheidingsteken komt niet overeen met de landinstelling; pas `delimiter` aan.
- Accenten worden vervormd: zonder `utf-8-sig` leest Excel soms een andere codering.
- JSON kan geen datumobjecten schrijven; zet ze om naar een tekst (`isoformat()`).

## Controle achteraf

Open het CSV-bestand in Excel en het JSON-bestand in een editor; controleer het aantal rijen.

> [!LET OP] Een CSV-cel die met `=`, `+`, `-` of `@` begint kan in Excel als formule worden gelezen. Rapporteer je gegevens van derden, controleer of ze zulke waarden bevatten.
---
id: python-paramiko-ssh-automatisering-concept
title: Paramiko: SSH-opdrachten vanuit Python (concept)
category: automatisering
subcategory: Python-patronen
description: Conceptuele uitleg van SSH vanuit Python met de externe module paramiko, met host-key-controle, sleutelauthenticatie, time-outs en exitcodes.
kind: concept
platform: Python 3.8 en hoger (externe module paramiko)
difficulty: gevorderd
tech: [Python, SSH]
tags: [paramiko, ssh, python ssh, SSHClient, exec_command, host key, RejectPolicy, AutoAddPolicy, key_filename, exitcode, remote, automatisering, fabric, subprocess ssh]
wp: [P2-K1-W2, P2-K1-W3]
related: [python-venv-pip-requests-json, python-subprocess-timeout-exitstatus, python-pip-hash-pinned-dependencies]
status: unverified
source: Paramiko documentatie | https://www.paramiko.org/ | unverified | niet live gecontroleerd
---
## Doel

Met `paramiko` voer je opdrachten uit op een Linux-server vanuit een Python-script, zonder de `ssh`-opdracht aan te roepen. Dit is een conceptartikel: controleer de details in de documentatie van de versie die je installeert.

## Wanneer gebruik je dit?

- Je wilt dezelfde opdracht op veel servers draaien en de resultaten verwerken.
- Je kunt geen configuratiebeheertool (zoals Ansible) gebruiken of die is te zwaar voor de klus.

## Installeren

```bash change
python3 -m venv .venv
. .venv/bin/activate
pip install paramiko
```

## Voorbeeld

```python change
import sys
import paramiko

client = paramiko.SSHClient()
client.load_system_host_keys()
client.set_missing_host_key_policy(paramiko.RejectPolicy())

try:
    client.connect(
        hostname="srv01.example.com",
        username="beheer",
        key_filename="/home/beheer/.ssh/id_ed25519",
        timeout=10,
    )
    stdin, stdout, stderr = client.exec_command("df -h /", timeout=30)
    uitvoer = stdout.read().decode("utf-8", errors="replace")
    fouten = stderr.read().decode("utf-8", errors="replace")
    code = stdout.channel.recv_exit_status()
    print(uitvoer)
    if code != 0:
        print(f"Exitcode {code}: {fouten}", file=sys.stderr)
        sys.exit(code)
finally:
    client.close()
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `load_system_host_keys()` | laadt bekende hostsleutels uit `known_hosts` |
| `RejectPolicy` | weigert onbekende hosts; veilig |
| `AutoAddPolicy` | accepteert elke nieuwe hostsleutel; onveilig voor productie (man-in-the-middle) |
| `key_filename` | pad naar de privesleutel; gebruik een sleutel met passphrase of een agent |
| `timeout` | time-out voor opbouwen van de verbinding; `exec_command(timeout=)` voor de opdracht |
| `recv_exit_status()` | de exitcode van de opdracht |

## Veelvoorkomende fouten

- `paramiko.ssh_exception.SSHException: Server ... not found in known_hosts`: de host is onbekend. Voeg de sleutel eerst via een gecontroleerd kanaal toe aan `known_hosts`.
- `AuthenticationException`: verkeerde sleutel of gebruiker, of de server accepteert dat sleuteltype niet.
- Opdrachten met veel uitvoer kunnen blijven hangen als je `stdout` en `stderr` niet beide leegleest.
- Een opdracht die je met tekst van buiten samenstelt kan een injectierisico zijn; bouw de opdracht niet uit onvertrouwde invoer.

## Controle achteraf

Controleer de exitcode en vergelijk de uitvoer met dezelfde opdracht handmatig via `ssh`.

> [!WAARSCHUWING] Gebruik `AutoAddPolicy` niet buiten een testomgeving. Zet geen wachtwoorden in het script; gebruik sleutels en beperk de rechten van het account tot wat de opdracht nodig heeft.

> [!VERIFIEER] Controleer in de actuele paramiko-documentatie welke sleuteltypen en parameters jouw versie ondersteunt.
---
id: jq-spiekbrief-json-verwerken-scripts
title: jq-spiekbrief: JSON filteren en omvormen in scripts
category: automatisering
subcategory: Spiekbriefjes
description: De belangrijkste jq-patronen voor beheerders: velden kiezen, filteren, tellen, groeperen, naar CSV omzetten en variabelen veilig meegeven.
kind: reference
platform: Linux, macOS en Windows (jq als losse tool)
difficulty: gemiddeld
tech: [jq, JSON, Bash]
tags: [jq, json, spiekbrief, cheat sheet, select, map, length, group_by, "@csv", "--arg", "-r", "-e", parsen, api, curl, filter, to_entries]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-rest-json, api-paginering-beheerintegraties, curl-in-scripts-betrouwbaar-gebruiken]
status: unverified
source: jq handleiding | https://jqlang.github.io/jq/manual/ | unverified | niet live gecontroleerd
---
## Doel

`jq` is het commando voor JSON op de commandoregel, vergelijkbaar met `ConvertFrom-Json` plus `Where-Object` in PowerShell. Deze spiekbrief geeft patronen die in beheerscripts steeds terugkomen.

## Wanneer gebruik je dit?

- Je verwerkt de uitvoer van een REST-API in een Bash-script.
- Je leest een JSON-configuratiebestand of een logregel in JSON-vorm.

## Voorbeeldgegevens

Alle voorbeelden gebruiken `servers.json`:

```json
{
  "servers": [
    {"naam": "SRV01", "os": "linux", "vrij": 22.5, "tags": ["web", "prod"]},
    {"naam": "SRV02", "os": "windows", "vrij": 8.1, "tags": ["db"]}
  ]
}
```

## Patronen

| Doel | Filter |
|---|---|
| een veld | `.servers[0].naam` |
| alle namen | `.servers[].naam` |
| filteren | `.servers[] \| select(.vrij < 10)` |
| nieuwe vorm | `.servers[] \| {naam, os}` |
| aantal | `.servers \| length` |
| groeperen | `.servers \| group_by(.os) \| map({os: .[0].os, aantal: length})` |
| standaardwaarde | `.servers[].commentaar // "geen"` |
| lijst bevat waarde | `.servers[] \| select(.tags \| index("prod"))` |

## Commando's

Namen van servers met weinig vrije ruimte, als gewone tekst (`-r` laat de aanhalingstekens weg):

```bash safe
jq -r '.servers[] | select(.vrij < 10) | .naam' servers.json
```

Naar CSV:

```bash safe
jq -r '.servers[] | [.naam, .os, .vrij] | @csv' servers.json
```

Een waarde uit het script veilig meegeven (nooit in de filtertekst plakken):

```bash safe
min_vrij=15
jq --argjson min "$min_vrij" '.servers[] | select(.vrij < $min) | .naam' servers.json
```

Exitcode laten afhangen van het resultaat (`-e`: afsluitcode 1 als de laatste uitvoer `false` of `null` is):

```bash safe
jq -e '.servers | map(select(.vrij < 10)) | length == 0' servers.json >/dev/null \
  && echo "Alles OK" || echo "Servers met weinig ruimte"
```

Van een API, samen met curl:

```bash safe
curl -sS --fail --max-time 20 https://api.example.com/v1/items | jq -r '.items[] | "\(.id)\t\(.status)"'
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-r` | ruwe uitvoer zonder aanhalingstekens |
| `-e` | exitcode op basis van de uitvoer |
| `--arg naam waarde` | geeft een tekstwaarde door als `$naam` |
| `--argjson naam json` | geeft een getal of JSON-waarde door |
| `-s` | leest alle invoer in een array (slurp) |
| `-c` | compacte uitvoer op een regel |

## Veelvoorkomende fouten

- `parse error: Invalid numeric literal`: de invoer is geen JSON (bijvoorbeeld een HTML-foutpagina). Controleer eerst de HTTP-status.
- `Cannot iterate over null`: het veld bestaat niet; gebruik `.items[]?` of een standaardwaarde.
- Dubbele aanhalingstekens in de shell: zet het filter in enkele aanhalingstekens.
- Getallen als tekst: `"22.5"` en `22.5` vergelijken anders.

## Controle achteraf

Test een filter eerst op een klein voorbeeldbestand en vergelijk de uitkomst met wat je verwacht.

> [!WAARSCHUWING] Bouw een filter niet door gebruikersinvoer in de filtertekst te plakken. Gebruik `--arg` om injectie te voorkomen.
---
id: curl-in-scripts-betrouwbaar-gebruiken
title: curl in scripts: fouten, time-outs en retries correct afhandelen
category: automatisering
subcategory: Spiekbriefjes
description: curl-opties die een script betrouwbaar maken: --fail, time-outs, --retry, statuscode ophalen met -w en geheimen buiten de commandoregel houden.
kind: reference
platform: Linux, macOS, Windows 10/11 (curl.exe)
difficulty: gemiddeld
tech: [curl, Bash, HTTP]
tags: [curl, "--fail", "--max-time", "--connect-timeout", "--retry", "-w", http_code, "-sS", "-L", "-o", "--data-urlencode", script, api, time-out, statuscode, exitcode, curl.exe]
wp: [P2-K1-W2, P2-K1-W3]
related: [http-statuscodes-rest, rest-api-headers-auth-curl-postman, jq-spiekbrief-json-verwerken-scripts, python-http-retries-timeouts]
status: unverified
source: curl documentatie | https://curl.se/docs/manpage.html | unverified | niet live gecontroleerd
---
## Doel

Een gewone `curl`-aanroep geeft ook bij een HTTP-fout (zoals 404 of 500) exitcode 0 en blijft zonder time-out lang wachten. Voor scripts heb je een paar opties nodig om fouten echt als fout te zien.

## Wanneer gebruik je dit?

- Een script roept een API of webhook aan.
- Een geplande controle moet falen als de service niet goed antwoordt.

> [!INFO] In Windows PowerShell 5.1 is `curl` een alias voor `Invoke-WebRequest`. Gebruik `curl.exe` om het echte programma aan te roepen.

## Commando's

Basis voor scripts: stil, toon fouten, faal bij HTTP-fout, time-outs en beperkte retries:

```bash safe
curl -sS --fail --connect-timeout 5 --max-time 30 --retry 3 --retry-delay 2 \
  -o /tmp/antwoord.json https://api.example.com/v1/status
echo "exitcode: $?"
```

Alleen de HTTP-statuscode opvragen:

```bash safe
code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 https://example.com/health)
echo "Status: $code"
[ "$code" = "200" ] || exit 1
```

POST met JSON-gegevens en een token uit een omgevingsvariabele:

```bash change
curl -sS --fail --max-time 30 -X POST https://api.example.com/v1/items \
  -H "Authorization: Bearer ${API_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"naam":"test"}'
```

Formuliergegevens met speciale tekens veilig coderen:

```bash change
curl -sS --fail --data-urlencode "zoek=prijs & korting" https://example.com/zoek
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-s` | geen voortgangsmeter |
| `-S` | toon toch de foutmelding (samen met `-s`) |
| `--fail` (`-f`) | geef exitcode 22 bij HTTP-status van 400 of hoger, en toon geen foutpagina |
| `--connect-timeout` | seconden voor het opbouwen van de verbinding |
| `--max-time` | maximale totale duur in seconden |
| `--retry N` | N pogingen bij tijdelijke fouten |
| `-w '%{http_code}'` | schrijft de statuscode na afloop uit |
| `-L` | volg redirects |
| `-o` | schrijf de uitvoer naar een bestand |

## Voorbeelduitvoer

```text output
curl: (22) The requested URL returned error: 404
exitcode: 22
```

## Veelvoorkomende fouten

- Zonder `--fail` slaagt een 500-antwoord met exitcode 0 en verwerkt je script de foutpagina als gegevens.
- Zonder `--max-time` kan een script eindeloos blijven hangen.
- `--retry` herhaalt alleen bij bepaalde tijdelijke fouten; niet bij elke fout. Controleer de documentatie.
- Een token met `-H "Authorization: ..."` is zichtbaar in de procestabel (`ps`) van de computer.

## Controle achteraf

Test met een bewust verkeerde URL en controleer dat de exitcode ongelijk aan 0 is en het script stopt.

> [!WAARSCHUWING] Gebruik `-k` (TLS-controle uit) niet om een certificaatfout te omzeilen. Los de keten op. Houd tokens uit de commandoregel door een configuratiebestand met beperkte rechten te gebruiken via de optie `-K`.
---
id: script-injectie-en-geheimen-reviewchecklist
title: Scriptreview: injectie, geheimen en rechten controleren
category: automatisering
subcategory: Script-kwaliteit en veiligheid
description: Een reviewchecklist voor PowerShell-, Bash- en Python-scripts met nadruk op commando-injectie, geheimen, tijdelijke bestanden, rechten en downloads.
kind: reference
platform: PowerShell, Bash, Python
difficulty: gevorderd
tech: [PowerShell, Bash, Python, Security]
tags: [script review, code review, injectie, command injection, Invoke-Expression, eval, shell=True, secrets, geheimen, mktemp, least privilege, checklist, veiligheid, quoting, tls, hardcoded wachtwoord]
wp: [P2-K1-W2, P2-K1-W3]
related: [veilig-scripten-checklist-idempotentie, powershell-secrets-credentials, python-subprocess-timeout-exitstatus, linux-shellcheck-scriptcontrole]
status: unverified
source: OWASP - Command Injection | https://owasp.org/www-community/attacks/Command_Injection | unverified | niet live gecontroleerd
---
## Doel

Een checklist om een beheerscript voor gebruik door te lopen. Het idee: wat gebeurt er als een invoerwaarde of bestandsnaam kwaadaardig of onverwacht is, en wat lekt het script?

## Wanneer gebruik je dit?

- Voordat een script naar productie of in een geplande taak gaat.
- Bij het beoordelen van een script van een collega of van internet.

## Checklist

1. Invoer en injectie
   - PowerShell: geen `Invoke-Expression` op tekst die uit invoer komt; geef parameters als argumenten mee.
   - Bash: geen `eval` op invoer; zet variabelen altijd tussen dubbele aanhalingstekens (`"$var"`).
   - Python: `subprocess.run([...])` met een lijst en zonder `shell=True` bij waarden van buiten.
   - SQL: gebruik parameters (`?` of benoemde parameters), geen tekstplakken.
2. Geheimen
   - Geen wachtwoorden of tokens in het script, in de repository of in een parameter op de commandoregel.
   - Gebruik een kluis, SecretManagement, een omgevingsvariabele of een bestand met beperkte rechten.
   - Controleer dat geheimen niet in logbestanden, transcripts of foutmeldingen belanden.
3. Rechten
   - Draait het script met de minste rechten die nodig zijn? Geen domeinbeheerder voor een bestandsklus.
   - Zijn de scriptmap en de configuratiebestanden alleen schrijfbaar door beheerders? Anders kan een gewone gebruiker de code wijzigen die als beheerder draait.
4. Bestanden
   - Tijdelijke bestanden met `mktemp` (Bash), `New-TemporaryFile` (PowerShell) of `tempfile` (Python), niet met een voorspelbare naam in een gedeelde map.
   - Controleer paden voordat je verwijdert; gebruik `-WhatIf` of een testrun voor destructieve stappen.
5. Netwerk
   - TLS-controle niet uitzetten.
   - Gedownloade bestanden controleren met een hash of handtekening voordat je ze uitvoert; voer niet blind `curl | sh` uit.
6. Gedrag
   - Foutafhandeling: stopt het script bij een fout en meldt het dat?
   - Idempotent en met een time-out voor externe aanroepen?

## Commando's

Voorbeeld van een onveilig en een veilig patroon.

```powershell safe
# Onveilig (voer dit NIET uit): voert tekst uit als code
# Invoke-Expression "Get-Item $pad"

# Veilig: het pad is een argument, geen code
Get-Item -LiteralPath $pad
```

```bash safe
# Veilig: variabele tussen aanhalingstekens en opties beeindigen met --
rm -- "$bestand"
```

```python safe
import subprocess
# Veilig: lijst met argumenten, geen shell
subprocess.run(["ping", "-c", "1", host], check=True, timeout=10)
```

## Veelvoorkomende fouten

- Een bestandsnaam die met `-` begint wordt als optie gelezen; gebruik `--` of een volledig pad.
- Een variabele met spaties zonder aanhalingstekens splitst in meerdere argumenten.
- Het script is in orde, maar de map waarin het staat is door iedereen beschrijfbaar.
- `ShellCheck` (Bash) en `PSScriptAnalyzer` (PowerShell) vinden een deel van deze problemen automatisch.

## Controle achteraf

Voer de checklist uit met een tweede persoon (vierogenprincipe) en noteer de uitkomst bij het script in versiebeheer.

> [!WAARSCHUWING] Een script van internet draai je eerst in een testomgeving en alleen nadat je elke regel hebt gelezen.
---
id: automatisering-roi-berekenen-tijdwinst
title: Het rendement van automatisering berekenen
category: automatisering
subcategory: Besluitvorming
description: Een eenvoudige rekenmethode om te bepalen of een taak automatiseren loont: tijdwinst, bouw- en onderhoudskosten, terugverdientijd en niet-financiele opbrengsten.
kind: concept
platform: Algemeen
difficulty: beginner
tech: [Automatisering, PowerShell]
tags: [roi, rendement, terugverdientijd, payback, kosten baten, tijdwinst, automatiseren of niet, onderhoudskosten, business case, uurtarief, prioriteren, xkcd]
wp: [P2-K1-W2, P2-K1-W3]
related: [veilig-scripten-checklist-idempotentie, git-voor-beheerders-workflow, ansible-concept-playbook]
status: unverified
---
## Doel

Niet elke taak is het automatiseren waard. Met een korte berekening onderbouw je de keuze en kies je de klus die het meeste oplevert.

## Wanneer gebruik je dit?

- Je moet kiezen tussen meerdere automatiseringsideeen.
- Je schrijft een voorstel voor je leidinggevende.

## Formule

- Jaarlijkse besparing = aantal keer per jaar x minuten per keer x uurtarief / 60
- Jaarlijkse kosten = onderhoudsuren per jaar x uurtarief
- Eenmalige kosten = bouwuren x uurtarief
- Terugverdientijd in maanden = eenmalige kosten / ((jaarlijkse besparing - jaarlijkse kosten) / 12)

## Voorbeeld met realistische waarden

Een beheerder maakt elke week 5 keer een rapport van 20 minuten. Het uurtarief (intern) is 45 euro. Een script bouwen kost 12 uur, onderhoud 4 uur per jaar.

```powershell safe
$keerPerJaar   = 5 * 48
$minuten       = 20
$tarief        = 45
$bouwUren      = 12
$onderhoudUren = 4

$besparing  = $keerPerJaar * $minuten / 60 * $tarief
$eenmalig   = $bouwUren * $tarief
$jaarkosten = $onderhoudUren * $tarief
$maanden    = $eenmalig / (($besparing - $jaarkosten) / 12)

"Besparing per jaar : {0:N0} euro" -f $besparing
"Eenmalige kosten   : {0:N0} euro" -f $eenmalig
"Jaarlijkse kosten  : {0:N0} euro" -f $jaarkosten
"Terugverdientijd   : {0:N1} maanden" -f $maanden
```

```text output
Besparing per jaar : 3.600 euro
Eenmalige kosten   : 540 euro
Jaarlijkse kosten  : 180 euro
Terugverdientijd   : 1,9 maanden
```

## Waar je op moet letten

| Punt | Uitleg |
|---|---|
| Onderhoud | scripts breken bij wijzigingen in systemen; reken er uren voor |
| Frequentie | een taak van een uur die een keer per jaar voorkomt is zelden de moeite |
| Foutreductie | minder handmatige fouten is vaak waardevoller dan de tijdwinst; de waarde is lastig in euro's uit te drukken |
| Kennis | als alleen een persoon het script begrijpt, is dat een risico; documenteer het |
| Opleiding | de eerste keer duurt langer dan de berekening |

## Veelvoorkomende fouten

- Bouwuren onderschatten: reken testen, documentatie en foutafhandeling mee.
- Alleen de tijdwinst tellen en het onderhoud vergeten.
- Een taak automatiseren die binnenkort verdwijnt of verandert.

## Controle achteraf

Meet na drie maanden of de verwachte tijdwinst gehaald is, en stel de berekening bij.

> [!TIP] Rangschik ideeen op terugverdientijd en kies eerst de snelle winst met laag risico.

> [!INFO] Een niet-financieel argument (zoals veiligheid, naleving of beschikbaarheid) kan automatiseren rechtvaardigen, ook als de terugverdientijd lang is.
---
id: bats-bash-scripts-testen-concept
title: Bash-scripts testen met bats (concept)
category: automatisering
subcategory: Script-kwaliteit en veiligheid
description: Conceptuele introductie van bats-core voor het testen van Bash-scripts: testgevallen, run, status en output, en setup en teardown.
kind: concept
platform: Linux, macOS, Bash
difficulty: gevorderd
tech: [Bash, bats, testen]
tags: [bats, bats-core, bash testen, unit test, test automation, "@test", run, "$status", "$output", setup, teardown, ShellCheck, regressie, ci]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-pester-beheerscripts-testen, linux-shellcheck-scriptcontrole, bash-scriptbasis, ci-cd-github-actions-basis]
status: unverified
source: bats-core documentatie | https://bats-core.readthedocs.io/ | unverified | niet live gecontroleerd
---
## Doel

Met bats schrijf je kleine geautomatiseerde tests voor Bash-scripts. Zo merk je een kapotte wijziging voordat een script in productie een fout maakt. Het is het Bash-equivalent van Pester voor PowerShell.

## Wanneer gebruik je dit?

- Een script wordt vaak aangepast door meerdere mensen.
- Het script wijzigt systemen en een fout is duur.
- Je wilt tests laten draaien in CI.

> [!VERIFIEER] Installatiemethode en het precieze gedrag van hulpvariabelen kunnen per versie verschillen. Controleer de actuele bats-core-documentatie voor de versie die je gebruikt.

## Een testbestand

Bestand `test/backup.bats`, bij een script `backup.sh` dat bij een ontbrekend argument stopt met een foutmelding:

```bash safe
#!/usr/bin/env bats

setup() {
  TMP_DIR="$(mktemp -d)"
}

teardown() {
  rm -rf "$TMP_DIR"
}

@test "zonder argument stopt het script met een foutmelding" {
  run ./backup.sh
  [ "$status" -ne 0 ]
  [[ "$output" == *"Gebruik:"* ]]
}

@test "met een bronmap wordt een archief gemaakt" {
  mkdir "$TMP_DIR/bron"
  echo test > "$TMP_DIR/bron/bestand.txt"
  run ./backup.sh "$TMP_DIR/bron" "$TMP_DIR/uit"
  [ "$status" -eq 0 ]
  [ -n "$(ls "$TMP_DIR/uit")" ]
}
```

## Uitvoeren

```bash safe
bats test/
```

## Onderdelen

| Onderdeel | Betekenis |
|---|---|
| `@test "naam" { ... }` | een testgeval; het slaagt als alle commando's erin slagen |
| `run <commando>` | voert uit en legt exitcode en uitvoer vast in `$status` en `$output` |
| `[ "$status" -eq 0 ]` | een controle; faalt de test als het niet waar is |
| `setup`, `teardown` | draaien voor en na elke test |

## Voorbeelduitvoer

```text output
 ✓ zonder argument stopt het script met een foutmelding
 ✓ met een bronmap wordt een archief gemaakt

2 tests, 0 failures
```

## Veelvoorkomende fouten

- Een test die het echte systeem wijzigt (bijvoorbeeld `/etc`): werk altijd in een tijdelijke map.
- Het script heeft bij het inlezen al bijwerkingen (code buiten functies); splits het script in functies zodat je ze apart kunt testen.
- Tests zijn afhankelijk van de volgorde van elkaar; elke test moet op zichzelf werken.

## Controle achteraf

Maak de test bewust rood door het script kapot te maken en controleer dat bats de fout meldt.

> [!TIP] Combineer bats met ShellCheck: ShellCheck vangt syntaxfouten en riskante patronen, bats vangt gedragsfouten.
