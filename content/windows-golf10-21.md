---
id: win-int-svchost-service-groepering-geheugen
title: Svchost.exe-processen en servicegroepering in Windows begrijpen
category: windows
subcategory: Diagnostiek en Herstel
description: Begrijp waarom svchost.exe tientallen keren draait in Taakbeheer sinds Windows 10 1703 en achterhaal snel welke Windows-service hoog CPU- of geheugengebruik veroorzaakt.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Services, PowerShell]
tags: [svchost, service-host, taakbeheer, geheugenbeheer, tasklist, services, cpu-gebruik, internals]
wp: [B1-K1-W3, P2-K1-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, services-processen-beheren, win-int-windows-services-recovery-dependencies]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In Taakbeheer zie je op een moderne Windows 10- of Windows 11-werkplek al snel 50 tot 80 instanties van `svchost.exe` (Service Host). Gebruikers en beginnende beheerders denken soms aan malware of een geheugenlek, maar dit is normaal systeemgedrag. In dit artikel leer je waarom Windows services splitst over losse `svchost.exe`-processen en hoe je gericht vaststelt welke service verantwoordelijk is voor hoog CPU-, schijf- of RAM-gebruik.

## Servicegroepering en splitsingsdrempel

Windows-services die zijn opgebouwd als DLL-bestanden kunnen niet zelfstandig als proces starten; ze worden geladen door `C:\Windows\System32\svchost.exe`. Vroeger groepeerde Windows veel services in één proces om geheugen te besparen. Sinds Windows 10 versie 1703 splitst Windows deze services automatisch in aparte `svchost.exe`-processen zodra het systeem meer dan 3,5 GB RAM heeft. Dat verbetert de stabiliteit en beveiliging: als één service crasht, trekt die geen andere services mee.

| Onderdeel | Locatie of waarde | Betekenis |
| --- | --- | --- |
| Uitvoerbaar bestand | `C:\Windows\System32\svchost.exe` | Officiële host voor DLL-gebaseerde Windows-services |
| Splitsingsdrempel | `SvcHostSplitThresholdInKB` | Registerwaarde (standaard `3670016` KB = 3,5 GB) waarboven services worden gesplitst |
| Servicegroepen | `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Svchost` | Bevat de groepsnamen zoals `netsvcs`, `LocalService` en `DcomLaunch` |
| Voordeel splitsing | Procesisolatie | Crash van één service beïnvloedt geen andere services; exactere diagnostiek per PID |
| Uitzondering | `DcomLaunch`, `RpcSs` | Sommige kritieke systeemservices blijven om technische redenen gegroepeerd |

## Stappenplan en commando's

Gebruik `tasklist` vanuit de Opdrachtprompt of PowerShell om direct per `svchost.exe`-proces (PID) te zien welke services erin draaien.

```cmd safe
tasklist /svc /fi "imagename eq svchost.exe"
```

Wanneer één specifieke `svchost.exe` veel CPU of RAM verbruikt, koppel je in PowerShell de top-processen direct aan hun bijbehorende servicenaam en weergavenaam.

```powershell safe
# Top 10 svchost-processen op geheugengebruik koppelen aan servicenamen
$services = Get-CimInstance -ClassName Win32_Service | Where-Object { $_.ProcessId -ne 0 }
Get-Process -Name svchost | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 10 | ForEach-Object {
    $procId = $_.Id
    $gekoppeld = ($services | Where-Object { $_.ProcessId -eq $procId }).Name -join ', '
    [PSCustomObject]@{
        PID       = $procId
        RAM_MB    = [math]::Round($_.WorkingSet64 / 1MB, 1)
        Services  = $gekoppeld
    }
}
```

Controleer de geconfigureerde splitsingsdrempel in het register om te zien of het systeem standaard staat ingesteld.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control' -Name 'SvcHostSplitThresholdInKB' |
    Select-Object SvcHostSplitThresholdInKB
```

## Voorbeeld

Hieronder zie je voorbeelduitvoer van het PowerShell-overzicht waarmee je direct herkent welke service het meeste geheugen gebruikt binnen `svchost.exe`.

```text output
 PID RAM_MB Services
==== ====== ========
2148  142.6 SysMain
1892   98.4 wuauserv
3412   64.2 Dnscache
1104   51.8 DcomLaunch, PlugPlay, Power
4220   44.1 EventLog
2980   38.5 LanmanWorkstation
```

In deze uitvoer is direct te zien dat PID `1892` de Windows Update-service (`wuauserv`) host en PID `2148` de `SysMain`-service.

## Veelvoorkomende fouten

- **Een willekeurige `svchost.exe` beëindigen in Taakbeheer**: het geforceerd stoppen van een kritieke host (zoals `DcomLaunch` of `RpcSs`) veroorzaakt direct een systeemherstart of blauw scherm. Controleer altijd eerst welke service erin draait.
- **`svchost.exe` op een afwijkende locatie negeren**: de legitieme Windows-host staat uitsluitend in `C:\Windows\System32\svchost.exe` (en `SysWOW64` voor 32-bits). Een `svchost.exe` vanuit `AppData` of `Temp` is sterk verdacht.
- **`SvcHostSplitThresholdInKB` handmatig verhogen op moderne werkstations**: dit bespaart slechts tientallen megabytes RAM, maar maakt troubleshooting bij hoge CPU-belasting en servicecrashes een stuk lastiger.

## Controle achteraf

Verifieer dat alle draaiende `svchost.exe`-processen uit de juiste systeemmap komen en geen onverwachte executable-paden bevatten.

```powershell safe
Get-CimInstance -ClassName Win32_Process -Filter "Name = 'svchost.exe'" |
    Select-Object ProcessId, ExecutablePath | Sort-Object ExecutablePath -Unique
```

---
id: win-int-virtual-memory-commit-working-set
title: Geheugenbegrippen in Taakbeheer begrijpen: Commit, Working Set en Pools
category: windows
subcategory: Diagnostiek en Herstel
description: Leer het verschil tussen In gebruik, Gecommitteerd (Commit), Gecached, Paged Pool en Non-paged Pool in Taakbeheer om echte geheugenproblemen te onderscheiden van normaal Windows-gedrag.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Taakbeheer]
tags: [geheugen, virtual-memory, commit-charge, working-set, paged-pool, non-paged-pool, taakbeheer, ram]
wp: [B1-K1-W3, P2-K1-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, windows-resource-monitor-resmon-gebruik, windows-geavanceerde-systeeminstellingen-wisselbestand-pagefile]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een werkstation met 16 GB RAM dat 75% geheugengebruik toont, heeft niet automatisch een geheugenprobleem. Andersom kan een systeem met nog 30% vrij RAM toch foutmeldingen over onvoldoende geheugen geven als de Commit Limit is bereikt. In dit artikel leer je alle geheugentellers op het tabblad Prestaties van Taakbeheer juist te interpreteren en met PowerShell nauwkeurig uit te lezen.

## Overzicht van geheugenbegrippen

Windows beheert geheugen via een virtueel geheugenmodel waarin fysiek RAM en het wisselbestand (`pagefile.sys`) samenwerken. Elke teller in Taakbeheer meet een ander aspect van dat model.

| Term in Taakbeheer | Technische naam | Betekenis | Waarop letten bij storingen |
| --- | --- | --- | --- |
| In gebruik (Gecomprimeerd) | Active Working Sets + Kernel | Fysiek RAM dat actief door processen en Windows wordt gebruikt | Normaal tot 80%; bij >90% ontstaat veel paging naar schijf |
| Beschikbaar | Standby + Free | Fysiek RAM dat direct beschikbaar is voor nieuwe toewijzingen | Alleen zorgelijk als dit structureel onder 500 MB zakt |
| Gecommitteerd | Commit Charge / Commit Limit | Toegezegd virtueel geheugen t.o.v. RAM + huidige wisselbestand | Nadert eerste getal het tweede? Dan ontstaan Out-of-Memory fouten |
| Gecached | Standby + Modified Lists | Eerder gelezen bestanden en code in RAM voor snelle herstart | Hoog getal is gezond; Windows geeft dit direct vrij wanneer nodig |
| Gepagineerde pool | Paged Pool | Kernelgeheugen dat naar `pagefile.sys` mag worden verplaatst | Oplopende waarde (>1-2 GB) wijst op een driver- of handle-lek |
| Niet-gepagineerde pool | Non-paged Pool | Kernelgeheugen dat altijd in fysiek RAM moet blijven | Oplopende waarde (>1 GB op client) duidt vrijwel altijd op een driverlek |

## Stappenplan en commando's

Lees met PowerShell de exacte Commit Charge, Commit Limit en kernelpools uit via de Windows Performance Counters.

```powershell safe
# Huidige geheugenstatistieken uitlezen in GB en MB
$counters = @(
    '\Memory\Committed Bytes',
    '\Memory\Commit Limit',
    '\Memory\Available MBytes',
    '\Memory\Pool Paged Bytes',
    '\Memory\Pool Nonpaged Bytes'
)
$data = (Get-Counter -Counter $counters).CounterSamples

[PSCustomObject]@{
    CommitChargeGB = [math]::Round(($data[0].CookedValue / 1GB), 2)
    CommitLimitGB  = [math]::Round(($data[1].CookedValue / 1GB), 2)
    BeschikbaarMB  = [math]::Round($data[2].CookedValue, 0)
    PagedPoolMB    = [math]::Round(($data[3].CookedValue / 1MB), 1)
    NonPagedPoolMB = [math]::Round(($data[4].CookedValue / 1MB), 1)
}
```

Inspecteer vervolgens welke processen het meeste fysieke geheugen (Working Set) en gecommitteerde geheugen (Private Memory) claimen.

```powershell safe
# Top 10 processen op Private Memory (Commit) en Working Set
Get-Process | Sort-Object -Property PrivateMemorySize64 -Descending | Select-Object -First 10 |
    Select-Object Name, Id,
        @{Name='CommitMB'; Expression={[math]::Round($_.PrivateMemorySize64 / 1MB, 1)}},
        @{Name='WorkingSetMB'; Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}}
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde Windows 11-client met 16 GB RAM en een actief wisselbestand.

```text output
CommitChargeGB : 11.42
CommitLimitGB  : 19.75
BeschikbaarMB  : 6814
PagedPoolMB    : 482.3
NonPagedPoolMB : 312.8
```

Hier is nog ruim 8 GB ruimte over tot de Commit Limit en blijven zowel Paged Pool als Non-paged Pool ruim onder de 1 GB.

## Veelvoorkomende fouten

- **Hoog gecached geheugen zien als een probleem**: Windows houdt opzettelijk veel gegevens in het Standby-geheugen om programma's sneller te openen. "Vrij" RAM is onbenut RAM; kijk altijd naar `Beschikbaar` in plaats van `Vrij`.
- **Het wisselbestand volledig uitschakelen bij 16 of 32 GB RAM**: zonder pagefile daalt de Commit Limit tot de grootte van fysiek RAM. Applicaties die veel virtueel geheugen reserveren (zoals browsers of grafische software) crashen dan veel eerder, ook als er nog fysiek RAM over is.
- **Alleen naar Working Set kijken bij een geheugenlek**: een lekkend proces kan een deel van zijn geheugen naar het wisselbestand laten verplaatsen, waardoor de Working Set laag lijkt terwijl `CommitMB` blijft oplopen.

## Controle achteraf

Controleer via WMI/CIM de actuele grootte en piekbelasting van het wisselbestand om te bevestigen dat Windows automatisch kan meeschalen.

```powershell safe
Get-CimInstance -ClassName Win32_PageFileUsage |
    Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage
```

---
id: win-int-handles-threads-gdi-objecten
title: Handle-lekken en GDI-objectlimieten herkennen in Windows
category: windows
subcategory: Diagnostiek en Herstel
description: Herken handle-lekken, overmatig threadgebruik en het bereiken van de 10.000 GDI- of USER-objectlimiet in Taakbeheer, PowerShell en Process Explorer.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Sysinternals]
tags: [handles, threads, gdi-objecten, user-objecten, geheugenlek, taakbeheer, process-explorer, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [taakbeheer-gebruiken-prestaties-diagnose, windows-sysinternals-procmon-procexp-overzicht, win-int-virtual-memory-commit-working-set]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms loopt een Windows-applicatie vast, worden vensters plotseling zwart of wit, of verschijnen foutmeldingen zoals "Onvoldoende systeembronnen" terwijl CPU en RAM er normaal uitzien. De oorzaak is dan vaak een uitgeputte objectlimiet: een handle-lek, een exploderend aantal threads of het bereiken van de GDI- of USER-objectlimiet per proces. In dit artikel leer je deze problemen snel opsporen en analyseren.

## Objecttypen en standaardlimieten

Elk proces in Windows opent kernel- en grafische objecten om met bestanden, vensters en het systeem te werken. Wanneer een applicatie deze objecten aanmaakt maar niet meer sluit, ontstaat een lek.

| Objecttype | Functie | Standaardlimiet per proces | Symptoom bij uitputting |
| --- | --- | --- | --- |
| Handles (Ingangen) | Verwijzingen naar bestanden, registersleutels, events en mutexes | ~16 miljoen (praktisch beperkt door kernelpool) | Stijgende Paged/Non-paged Pool, trage hele machine |
| Threads | Uitvoeringseenheden binnen een proces | Begrensd door virtueel geheugen (stack per thread) | Hoge CPU door context-switching, fouten bij nieuwe threads |
| GDI-objecten | Grafische elementen zoals lettertypen, pennen, brushes en bitmaps | `10.000` (`GDIProcessHandleQuota`) | Zwarte/witte vensters, ontbrekende tekst, directe UI-crash |
| USER-objecten | Vensters, menu's, cursors en iconen | `10.000` (`USERProcessHandleQuota`) | Nieuwe dialoogvensters of knoppen openen niet meer |

## Stappenplan en commando's

Schakel eerst in Taakbeheer op het tabblad **Details** de extra kolommen in: klik met de rechtermuisknop op de kolomkop, kies **Kolommen selecteren** en vink **Ingangen**, **Threads**, **GDI-objecten** en **USER-objecten** aan.

Met PowerShell kun je direct de processen met de meeste open handles en threads inventariseren.

```powershell safe
# Top 10 processen gesorteerd op aantal open handles
Get-Process | Sort-Object -Property Handles -Descending | Select-Object -First 10 |
    Select-Object Name, Id, Handles,
        @{Name='Threads'; Expression={$_.Threads.Count}},
        @{Name='CommitMB'; Expression={[math]::Round($_.PrivateMemorySize64 / 1MB, 1)}}
```

Controleer de geconfigureerde GDI- en USER-limieten in het Windows-register om te zien of de standaardwaarde van 10.000 actief is.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Windows' |
    Select-Object GDIProcessHandleQuota, USERProcessHandleQuota
```

Om bij een verdacht proces te zien welk specifiek type handle (bijvoorbeeld een bestand of registersleutel) lekt, open je **Process Explorer** (Sysinternals) als administrator, selecteer je het proces en druk je op `Ctrl+H` om het onderste Handle-venster te openen.

## Voorbeeld

Hieronder zie je voorbeelduitvoer van een werkstation waarop een verouderde maatwerkapplicatie (`FactuurApp`) een duidelijk handle-lek vertoont.

```text output
Name          Id Handles Threads CommitMB
====          == ======= ======= ========
FactuurApp  6420   48912      34    412.5
System         4    4820     248      0.4
svchost     1892    2310      22     94.2
explorer    5104    2195      68    138.7
msedge      7120    1640      41    285.0
```

Terwijl normale desktopapplicaties meestal tussen de 500 en 3.000 handles gebruiken, zit `FactuurApp` op bijna 49.000 handles. Als dit getal elke minuut verder oploopt, is een handle-lek bevestigd.

## Veelvoorkomende fouten

- **De GDI-limiet blind verhogen als permanente oplossing**: het verhogen van `GDIProcessHandleQuota` (maximaal 65.536) stelt de crash alleen uit als een applicatie echt lekt; de oorzaak moet door een update of bugfix van de leverancier worden opgelost.
- **Een eenmalige piek verwarren met een lek**: een hoog aantal handles (bijvoorbeeld 4.000 bij een drukke browser of databaseclient) is alleen een lek als het aantal blijvend stijgt en na sluiten van tabbladen of vensters niet meer daalt.
- **Process Explorer zonder administratorrechten starten**: zonder verhoogde rechten kan Process Explorer geen handles inspecteren van services of processen die onder `SYSTEM` draaien.

## Controle achteraf

Meet het verdachte proces tweemaal met 60 seconden tussentijd om vast te stellen of het aantal handles na herstart of update stabiel blijft.

```powershell safe
# Twee metingen met 60 seconden interval voor een specifiek proces
1..2 | ForEach-Object {
    Get-Process -Name 'explorer' | Select-Object @{N='Tijd';E={(Get-Date).ToString('HH:mm:ss')}}, Name, Handles, @{N='Threads';E={$_.Threads.Count}}
    if ($_ -eq 1) { Start-Sleep -Seconds 60 }
}
```

---
id: win-int-ntfs-mft-usn-journal-basis
title: NTFS-basis voor beheerders: MFT, Recycle.Bin en USN Journal
category: windows
subcategory: Opslag en Bestanden
description: Begrijp de werking van de NTFS Master File Table (MFT), $Recycle.Bin, System Volume Information en het USN Journal en inspecteer ze veilig met fsutil en vssadmin.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, NTFS, Opslag]
tags: [ntfs, mft, usn-journal, recycle-bin, system-volume-information, fsutil, vssadmin, opslag]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-client-schijfprestaties-trim-ssd-defrag, win-int-winsxs-component-store-uitleg]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een C-schijf onverklaarbaar vol raakt, terwijl zichtbare gebruikersmappen weinig ruimte innemen, ligt de oorzaak vaak in verborgen NTFS-systeemstructuren zoals schaduwkopieën in `System Volume Information` of vergeten prullenbakken in `$Recycle.Bin`. In dit artikel leer je de vier belangrijkste NTFS-onderdelen voor werkplekbeheerders kennen en veilig uitlezen.

## Kernonderdelen van een NTFS-volume

NTFS slaat niet alleen gebruikersbestanden op, maar ook metadatabestanden en systeemmappen die essentieel zijn voor prestaties, herstel en wijzigingsregistratie.

| Onderdeel | Locatie | Functie | Praktisch aandachtspunt |
| --- | --- | --- | --- |
| Master File Table (`$MFT`) | Verborgen NTFS-metabestand | Database met een record (1024 bytes) per bestand en map | Groeit mee met miljoenen kleine bestanden; kleine bestanden (<700 B) staan resident in de MFT |
| `$Recycle.Bin` | Root van elk volume (`C:\$Recycle.Bin`) | Prullenbak met submappen per gebruikers-SID | Verwijderde bestanden krijgen namen `$R...` (data) en `$I...` (oorspronkelijk pad) |
| `System Volume Information` | Root van elk volume | Opslag voor Volume Shadow Copies (VSS), herstelpunten en indexen | Standaard alleen toegankelijk voor `SYSTEM`; beheer via `vssadmin`, niet handmatig |
| USN Journal (`$UsnJrnl`) | Verborgen NTFS-metabestand | Wijzigingslogboek van alle bestands- en mapacties | Gebruikt door Windows Search, backup-agents en EDR-sensoren |

## Stappenplan en commando's

Inspecteer de NTFS-eigenschappen, waaronder de grootte van de MFT en de clustergrootte, vanuit een verhoogde Opdrachtprompt of PowerShell-sessie.

```cmd admin
fsutil fsinfo ntfsinfo C:
```

Controleer de status en grootte van het USN Change Journal op station `C:`.

```cmd admin
fsutil usn queryjournal C:
```

Bekijk hoeveel ruimte `System Volume Information` inneemt voor schaduwkopieën (Volume Shadow Copies) en herstelpunten.

```cmd admin
vssadmin list shadowstorage
```

Inventariseer veilig welke SID-mappen in `C:\$Recycle.Bin` ruimte innemen (als administrator).

```powershell change admin
# Grootte per gebruikers-SID in de prullenbak op C: meten
Get-ChildItem -Path 'C:\$Recycle.Bin' -Directory -Force | ForEach-Object {
    $som = (Get-ChildItem -Path $_.FullName -File -Recurse -Force -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum).Sum
    [PSCustomObject]@{
        SID       = $_.Name
        GrootteMB = [math]::Round(($som / 1MB), 2)
    }
}
```

## Voorbeeld

Hieronder zie je een ingekorte uitvoer van `vssadmin list shadowstorage` op een Windows 11-werkstation.

```text output
Opslagkoppeling voor schaduwkopieën
   Voor volume: (C:)\\?\Volume{a1b2c3d4-0000-0000-0000-100000000000}\
   Volume voor opslag van schaduwkopieën: (C:)\\?\Volume{a1b2c3d4-0000-0000-0000-100000000000}\
   Gebruikte opslagruimte voor schaduwkopieën: 8.42 GB (3%)
   Toegewezen opslagruimte voor schaduwkopieën: 9.10 GB (3%)
   Maximale opslagruimte voor schaduwkopieën: 23.80 GB (10%)
```

In dit voorbeeld gebruikt `System Volume Information` ruim 8,4 GB aan schaduwkopieën, binnen een maximum van 10% van de schijf.

## Veelvoorkomende fouten

- **Handmatig rechten forceren op `System Volume Information`**: het overnemen van eigendom en handmatig verwijderen van bestanden in deze map kan Windows-herstelpunten, BitLocker-metadata of VSS-snapshots beschadigen. Gebruik altijd `vssadmin` of Systeembeveiliging.
- **Het USN Journal verwijderen om ruimte te besparen**: het USN Journal is meestal slechts enkele tientallen megabytes groot. Het verwijderen ervan dwingt backup-software en zoekindexering tot een volledige herindexering.
- **Alleen de eigen prullenbak legen op een gedeelde pc**: elke gebruiker heeft een eigen SID-submap in `$Recycle.Bin`. Oude, verwijderde profielen kunnen daarin nog gigabytes aan vergeten bestanden achterlaten.

## Controle achteraf

Controleer na het opschonen van oude herstelpunten of prullenbakken de beschikbare vrije ruimte op het NTFS-volume.

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, FileSystem,
    @{N='GrootteGB';E={[math]::Round($_.Size / 1GB, 1)}},
    @{N='VrijGB';E={[math]::Round($_.SizeRemaining / 1GB, 1)}}
```

---
id: win-int-uac-integrity-levels-tokens
title: Windows Mandatory Integrity Control en UAC split tokens begrijpen
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe Windows Mandatory Integrity Control (Low, Medium, High, System) en UAC split tokens werken en controleer tokens en privileges met whoami en icacls.
kind: concept
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, UAC, Beveiliging]
tags: [uac, integrity-level, split-token, whoami, privileges, mic, beveiliging, endpoint]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-uac-prompt-controleren, win-int-scheduled-tasks-system-vs-user, windows-sysinternals-procmon-procexp-overzicht]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs wanneer een gebruiker lid is van de lokale groep `Administrators`, krijgt een gestarte PowerShell-sessie of applicatie standaard toch "Toegang geweigerd" bij het wijzigen van systeembestanden of services. Dit komt door het split-tokenmechanisme van User Account Control (UAC) in combinatie met Mandatory Integrity Control (MIC). In dit artikel leer je hoe Integrity Levels werken en hoe je ze direct controleert.

## Integrity Levels en het UAC split token

Wanneer een beheerder zich aanmeldt op Windows, maakt de Local Security Authority (LSA) twee toegangstokens aan: een gefilterd standaardtoken (zonder actieve beheerdersrechten, op **Medium** Integrity Level) en een volledig gekoppeld beheerderstoken (op **High** Integrity Level). Alle normale programma's starten met het gefilterde token. Pas na bevestiging van een UAC-prompt ("Als administrator uitvoeren") start een proces met het High-token.

| Integrity Level | SID | Typisch gebruik | Toegang tot objecten |
| --- | --- | --- | --- |
| Low | `S-1-16-4096` | Browser-sandboxes, geïsoleerde renderprocessen | Mag niet schrijven naar Medium- of High-mappen zoals het gebruikersprofiel |
| Medium | `S-1-16-8192` | Standaard gebruikersprocessen en niet-verhoogde beheerderssessies | Normale lees-/schrijfrechten binnen eigen profiel |
| High | `S-1-16-12288` | Verhoogde (elevated) beheerdersprocessen na UAC-prompt | Mag systeemmappen (`C:\Windows`), HKLM en services beheren |
| System | `S-1-16-16384` | Windows-kernel en systeemservices (`NT AUTHORITY\SYSTEM`) | Hoogste lokale systeemintegriteit |

## Stappenplan en commando's

Controleer in een normale én in een verhoogde terminal het huidige Integrity Level en de status van de beheerdersgroep met `whoami /groups`.

```cmd safe
whoami /groups | findstr /i "Mandatory Administrators"
```

Bekijk welke specifieke Windows-privileges (zoals `SeDebugPrivilege` of `SeBackupPrivilege`) in het huidige token aanwezig en ingeschakeld zijn.

```cmd safe
whoami /priv
```

Controleer in PowerShell programmatisch of het huidige script met een verhoogd (High) beheerderstoken draait.

```powershell safe
# Controleren of huidige sessie elevated draait
$identiteit = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal  = [Security.Principal.WindowsPrincipal]::new($identiteit)
[PSCustomObject]@{
    Gebruiker = $identiteit.Name
    Elevated  = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}
```

Inspecteer eventuele expliciete Mandatory Integrity-labels op een map met `icacls`.

```cmd safe
icacls "%LOCALAPPDATA%Low"
```

## Voorbeeld

Hieronder zie je het verschil in `whoami /groups`-uitvoer voor dezelfde gebruiker in een standaard PowerShell-venster (boven) en een verhoogd venster (onder).

```text output
--- Standaard venster (gefilterd token) ---
BUILTIN\Administrators         Alias  S-1-5-32-544  Group used for deny only
Mandatory Label\Medium Mandatory Level  Label  S-1-16-8192

--- Verhoogd venster (elevated token) ---
BUILTIN\Administrators         Alias  S-1-5-32-544  Mandatory group, Enabled by default, Enabled group, Group owner
Mandatory Label\High Mandatory Level    Label  S-1-16-12288
```

In het standaard venster staat `BUILTIN\Administrators` op `Group used for deny only` en is het niveau `Medium`. Na UAC-elevatie wordt de groep actief en stijgt het niveau naar `High`.

## Veelvoorkomende fouten

- **Denken dat lidmaatschap van `Administrators` direct volledige rechten geeft**: zolang een proces niet verhoogd is gestart, blijven beheerdersprivileges uitgeschakeld en faalt elke schrijfactie naar `HKLM` of `C:\Windows\System32`.
- **UAC volledig uitschakelen via het register (`EnableLUA = 0`)**: hiermee schakel je split tokens en moderne app-isolatie uit, waardoor UWP/Microsoft Store-apps stoppen met werken en malware direct High-rechten erft.
- **Netwerkstations kwijt zijn in een verhoogde prompt**: een netwerkverbinding (`Z:`) die in het Medium-token is gekoppeld, is standaard niet zichtbaar in het High-token van dezelfde gebruiker omdat beide tokens een eigen aanmeldsessie hebben.

## Controle achteraf

Verifieer dat UAC (`EnableLUA`) actief is op het systeem zodat het split-tokenmodel intact blijft.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' |
    Select-Object EnableLUA, ConsentPromptBehaviorAdmin
```

---
id: win-int-windows-services-recovery-dependencies
title: Service-afhankelijkheden, Trigger Start en herstelacties beheren
category: windows
subcategory: Windows 11 Beheer
description: Begrijp en inspecteer opstarttypen zoals Automatic Delayed Start en Trigger Start, service-afhankelijkheden en automatische herstelacties met sc.exe en PowerShell.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Services, PowerShell]
tags: [services, dependencies, trigger-start, delayed-start, recovery, sc-exe, get-service, herstelacties]
wp: [B1-K1-W3, B1-K1-W1]
related: [services-processen-beheren, windows-powershell-get-service-dependentservices-herstart, windows-cmd-sc-query-config-services-beheren, win-int-svchost-service-groepering-geheugen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-service die niet start of steeds opnieuw uitvalt, wordt zelden geïsoleerd opgelost. Vaak ontbreekt een onderliggende afhankelijke service, is een Trigger Start-voorwaarde nog niet opgetreden, of staan de herstelacties bij een crash niet goed ingesteld. In dit artikel leer je opstarttypen, afhankelijkheden en herstelopties gericht te analyseren en configureren.

## Opstarttypen en service-eigenschappen

De Service Control Manager (SCM) gebruikt het opstarttype, eventuele triggers en afhankelijkheden om te bepalen wanneer en in welke volgorde services starten.

| Onderdeel | Waarde of optie | Werking |
| --- | --- | --- |
| Automatic | `AUTO_START` | Start direct tijdens het opstarten van Windows |
| Automatic (Delayed Start) | `AUTO_START (DELAYED)` | Start circa 120 seconden na de laatste gewone automatische service om opstarttijd te versnellen |
| Manual | `DEMAND_START` | Start alleen wanneer een gebruiker, taak of andere service erom vraagt |
| Manual (Trigger Start) | `DEMAND_START` + Trigger | Start automatisch bij een specifieke systeemgebeurtenis (bijv. netwerkverbinding of USB-apparaat) |
| Afhankelijkheden | `DependOnService` | Vereiste services die eerst moeten draaien voordat deze service kan starten |
| Herstelacties (Recovery) | 1e, 2e en volgende fout | Actie van SCM bij onverwachte crash: geen actie, herstarten, programma starten of herstart pc |

## Stappenplan en commando's

Bekijk configuratie, opstarttype en afhankelijkheden van een service (bijvoorbeeld `Spooler`) met `sc.exe`.

```cmd safe
sc qc Spooler
```

Inspecteer of een service gebruikmaakt van Trigger Start-regels (bijvoorbeeld `wuauserv` of `bthserv`).

```cmd safe
sc qtriggerinfo wuauserv
```

Controleer in PowerShell zowel de vereiste services (`RequiredServices`) als de services die afhankelijk zijn van een bepaalde service (`DependentServices`).

```powershell safe
# Vereiste en afhankelijke services opvragen
$svc = Get-Service -Name 'LanmanWorkstation'
[PSCustomObject]@{
    Service           = $svc.Name
    Status            = $svc.Status
    Vereist           = ($svc.RequiredServices.Name -join ', ')
    AfhankelijkHiervan = ($svc.DependentServices.Name -join ', ')
}
```

Controleer de ingestelde herstelacties bij een crash met `sc qfailure` en stel zo nodig een automatische herstart in (60 seconden wachttijd, teller reset na 1 dag).

```cmd safe
sc qfailure Spooler
```

```cmd admin
sc failure Spooler reset= 86400 actions= restart/60000/restart/60000/none/60000
```

## Voorbeeld

Hieronder zie je de uitvoer van `sc qfailure Spooler`, waarmee je direct ziet hoe de Service Control Manager reageert op crashes.

```text output
[SC] QueryServiceConfig2 SUCCESS

SERVICE_NAME: Spooler
        RESET_PERIOD (in seconds)    : 86400
        REBOOT_MESSAGE               :
        COMMAND_LINE                 :
        FAILURE_ACTIONS              : RESTART -- Delay = 60000 milliseconds.
                                       RESTART -- Delay = 60000 milliseconds.
                                       NONE -- Delay = 60000 milliseconds.
```

Bij een eerste en tweede crash herstart Windows de Print Spooler automatisch na 60 seconden; bij een derde crash binnen 24 uur blijft de service gestopt om een eindeloze crashloop te voorkomen.

## Veelvoorkomende fouten

- **Spaties na `=` vergeten bij `sc.exe`**: bij `sc failure` en `sc config` is een spatie direct ná het gelijkteken verplicht (`reset= 86400`), anders geeft `sc.exe` een syntaxfout.
- **Een service op `Manual (Trigger Start)` onterecht op `Automatic` zetten**: moderne Windows-services zoals `wuauserv` of `BFE`-gerelateerde triggers starten vanzelf zodra nodig. Ze op `Automatic` zetten vertraagt het opstarten zonder voordeel.
- **Herstelacties verwachten bij een normale foutcode**: standaard worden herstelacties alleen uitgevoerd als het serviceproces crasht zonder nette stopmelding. Voor herstel bij niet-nul exitcodes moet `sc failureflag <service> 1` worden ingeschakeld.

## Controle achteraf

Verifieer na wijzigingen de opstartconfiguratie en herstelinstellingen van de service.

```cmd safe
sc qc Spooler & sc qfailure Spooler
```

---
id: win-int-scheduled-tasks-system-vs-user
title: Geplande taken: verschil tussen SYSTEM, LOCAL SERVICE, NETWORK SERVICE en gebruiker
category: windows
subcategory: Windows 11 Beheer
description: Kies het juiste uitvoeringsaccount voor Windows Taakplanner-taken door het verschil te kennen tussen SYSTEM, LOCAL SERVICE, NETWORK SERVICE en gebruikersaccounts.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Task Scheduler, PowerShell]
tags: [scheduled-tasks, taakplanner, system, local-service, network-service, schtasks, beveiliging, automatisering]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-taakplanner-schtasks, win-int-uac-integrity-levels-tokens, services-processen-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een PowerShell-script dat handmatig prima werkt, faalt regelmatig zodra je het inplant via Windows Taakplanner. Meestal ligt dat aan het gekozen uitvoeringsaccount: een taak onder `SYSTEM` heeft bijvoorbeeld geen toegang tot netwerkshares van een gebruiker en laadt een heel ander `HKCU`-registerprofiel. In dit artikel leer je precies wanneer je welk ingebouwd account of gebruikersaccount kiest.

## Vergelijking van uitvoeringsaccounts

Windows biedt drie ingebouwde serviceaccounts naast gewone lokale of domeingebruikers. Volg altijd het principe van minimale rechten (least privilege).

| Account | Lokale rechten | Netwerkidentiteit | Gebruikersprofiel (`HKCU` / `AppData`) | Geschikt voor |
| --- | --- | --- | --- | --- |
| `NT AUTHORITY\SYSTEM` | Volledig systeembeheer (hoogste lokale rechten) | Computeraccount (`DOMEIN\PC$`) | Systeemprofiel (`System32\config\systemprofile`) | Systeemonderhoud, updates, beheerscripts op de lokale machine |
| `NT AUTHORITY\LOCAL SERVICE` | Beperkt (vergelijkbaar met standaardgebruiker) | Anoniem (geen domeinauthenticatie) | Eigen beperkt serviceprofiel | Lokale taken die geen beheerrechten en geen netwerktoegang nodig hebben |
| `NT AUTHORITY\NETWORK SERVICE` | Beperkt (vergelijkbaar met standaardgebruiker) | Computeraccount (`DOMEIN\PC$`) | Eigen beperkt serviceprofiel | Taken die wel als computeraccount het netwerk op moeten, maar lokaal geen admin nodig hebben |
| Gebruikersaccount | Volgens groepslidmaatschap (optioneel verhoogd) | Eigen gebruikersaccount | Eigen gebruikersprofiel | Taken die netwerkshares, OneDrive of gebruikersinstellingen aanspreken |

## Stappenplan en commando's

Inspecteer bestaande taken en onder welk account (`UserId`) en met welk niveau (`RunLevel`) ze draaien.

```powershell safe
# Alle actieve niet-Microsoft-taken en hun uitvoeringsaccount tonen
Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' } | ForEach-Object {
    [PSCustomObject]@{
        Naam     = $_.TaskName
        Pad      = $_.TaskPath
        Account  = $_.Principal.UserId
        RunLevel = $_.Principal.RunLevel
        Status   = $_.State
    }
}
```

Controleer de laatste uitvoeringstijd en resultaatcode van een specifieke taak met `Get-ScheduledTaskInfo`.

```powershell safe
Get-ScheduledTaskInfo -TaskName 'BeheerLogOpschonen' |
    Select-Object TaskName, LastRunTime, LastTaskResult, NextRunTime
```

Maak een voorbeeldtaak aan die onder `NT AUTHORITY\SYSTEM` draait (geen opgeslagen wachtwoord nodig, draait ook als niemand is aangemeld).

```powershell change admin
$actie     = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Beheer\Scripts\Opschonen.ps1"'
$trigger   = New-ScheduledTaskTrigger -Daily -At '03:00'
$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\SYSTEM' -LogonType ServiceAccount -RunLevel Highest

Register-ScheduledTask -TaskName 'BeheerLogOpschonen' -Action $actie -Trigger $trigger -Principal $principal
```

## Voorbeeld

Hieronder zie je voorbeelduitvoer van het overzicht met uitvoeringsaccounts op een beheerd Windows 11-werkstation.

```text output
Naam                Pad Account              RunLevel Status
====                === =======              ======== ======
BeheerLogOpschonen  \   NT AUTHORITY\SYSTEM  Highest  Ready
SyncGebruikerMap    \   CORP\j.bakker        Limited  Ready
InventarisatieAgent \   NT AUTHORITY\NETWORK SERVICE Limited Ready
```

De onderhoudstaak draait verhoogd onder `SYSTEM`, terwijl de gebruikerssynchronisatie onder het eigen account met `Limited`-rechten draait.

## Veelvoorkomende fouten

- **Een taak onder `SYSTEM` proberen te laten schrijven naar een persoonlijke netwerkshare**: `SYSTEM` authenticeert over het netwerk als `COMPUTERNAAM$`, niet als de ingelogde gebruiker. Geef het computeraccount rechten of gebruik een dedicated serviceaccount.
- **Stationletters (`Z:`) gebruiken in een niet-interactieve taak**: gekoppelde netwerkstations bestaan alleen in de interactieve gebruikerssessie. Gebruik in geplande taken altijd volledige UNC-paden (`\\fileserver\share\map`).
- **Optie "Uitvoeren ongeacht of gebruiker is aangemeld" met "Wachtwoord niet opslaan" (S4U) combineren met netwerktoegang**: met S4U heeft de taak alleen toegang tot lokale bronnen; voor netwerkshares is een opgeslagen wachtwoord of een Group Managed Service Account (gMSA) nodig.

## Controle achteraf

Voer de taak direct handmatig uit en controleer of `LastTaskResult` de waarde `0` (succes) teruggeeft.

```powershell change admin
Start-ScheduledTask -TaskName 'BeheerLogOpschonen'
Start-Sleep -Seconds 3
Get-ScheduledTaskInfo -TaskName 'BeheerLogOpschonen' | Select-Object TaskName, LastRunTime, LastTaskResult
```

---
id: win-int-winsxs-component-store-uitleg
title: C:\Windows\WinSxS begrijpen en veilig meten met DISM
category: windows
subcategory: Opslag en Bestanden
description: Begrijp waarom C:\Windows\WinSxS door NTFS hard links veel groter lijkt dan het werkelijk is en meet en schoon de Component Store veilig op met DISM.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, DISM, NTFS]
tags: [winsxs, component-store, dism, hard-links, schijfruimte, opschonen, analyzecomponentstore, opslag]
wp: [B1-K1-W3, B1-K1-W1]
related: [win-int-ntfs-mft-usn-journal-basis, windows-client-schijfprestaties-trim-ssd-defrag]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerders die schijfruimte op de C-schijf analyseren schrikken vaak van `C:\Windows\WinSxS`, omdat Windows Verkenner en veel mapgrootte-tools daar 12 tot 20 GB rapporteren. Handmatig bestanden uit `WinSxS` verwijderen maakt Windows echter onherstelbaar kapot. In dit artikel leer je hoe NTFS hard links de weergave vertekenen en hoe je met `DISM` de echte omvang meet en veilig opschoont.

## Hard links en de Component Store

`C:\Windows\WinSxS` is de Windows Component Store. Hier staan alle systeembestanden voor geïnstalleerde onderdelen, updates en terugdraai-opties. De meeste bestanden in `C:\Windows\System32` zijn geen kopieën, maar **NTFS hard links** die verwijzen naar exact dezelfde onderliggende schijfclusters als het bestand in `WinSxS`. Verkenner telt elke hard link opnieuw mee, waardoor schijfruimte dubbel wordt geteld.

| DISM-onderdeel | Betekenis | Op te schonen? |
| --- | --- | --- |
| Actual Size of Component Store | Werkelijke totale grootte van `WinSxS` op schijf | Deels |
| Shared with Windows | Bestanden die via hard links gedeeld worden met `System32` e.d. | Nee, actief in gebruik door Windows |
| Backups and Disabled Features | Oudere versies van vervangen updates en uitgeschakelde onderdelen | Ja, veilig via `/StartComponentCleanup` |
| Cache and Temporary Data | Tijdelijke bestanden uit update-installaties | Ja, automatisch of via DISM |
| Reclaimable Packages | Aantal oudere updatepakketten dat verwijderd kan worden | Ja, indien groter dan 0 |

## Stappenplan en commando's

Laat eerst zien hoe hard links werken door de gekoppelde paden van een standaard Windows-bestand op te vragen met `fsutil`.

```cmd safe
fsutil hardlink list C:\Windows\System32\notepad.exe
```

Meet vervolgens de echte grootte van de Component Store met `DISM /AnalyzeComponentStore` in een verhoogde terminal.

```cmd admin
DISM /Online /Cleanup-Image /AnalyzeComponentStore
```

Als DISM aangeeft dat opschonen wordt aanbevolen (`Component Store Cleanup Recommended : Yes`), ruim je verouderde updateversies veilig op.

```cmd admin
DISM /Online /Cleanup-Image /StartComponentCleanup
```

Alleen wanneer je extreem krap zit in schijfruimte én zeker weet dat je geen enkele geïnstalleerde Windows-update meer hoeft te verwijderen, kun je de optie `/ResetBase` toevoegen.

```cmd admin
DISM /Online /Cleanup-Image /StartComponentCleanup /ResetBase
```

## Voorbeeld

Hieronder zie je voorbeelduitvoer van `DISM /Online /Cleanup-Image /AnalyzeComponentStore` op een Windows 11-werkstation.

```text output
Windows Explorer Reported Size of Component Store : 14.82 GB

Actual Size of Component Store : 10.24 GB

    Shared with Windows : 7.12 GB
    Backups and Disabled Features : 2.86 GB
    Cache and Temporary Data : 264.18 MB

Date of Last Cleanup : 2026-10-14 03:18:42

Number of Reclaimable Packages : 3
Component Store Cleanup Recommended : Yes
```

Hoewel Verkenner bijna 15 GB rapporteert, is 7,12 GB gedeeld met Windows zelf en is ongeveer 2,86 GB daadwerkelijk terug te winnen door `/StartComponentCleanup`.

## Veelvoorkomende fouten

- **Handmatig mappen of bestanden verwijderen uit `C:\Windows\WinSxS`**: hiermee breek je Windows Update, `sfc /scannow` en het inschakelen van optionele Windows-onderdelen.
- **`/ResetBase` standaard op alle werkstations uitvoeren**: na `/ResetBase` kunnen reeds geïnstalleerde cumulatieve updates niet meer worden verwijderd als een update later problemen geeft.
- **Vergeten dat Windows dit ook automatisch doet**: de geplande taak `\Microsoft\Windows\Servicing\StartComponentCleanup` draait periodiek wanneer het systeem inactief is en ruimt componenten op die ouder zijn dan 30 dagen.

## Controle achteraf

Voer de analyse opnieuw uit om te bevestigen dat de terugwinbare pakketten zijn opgeschoond en het advies op `No` staat.

```cmd admin
DISM /Online /Cleanup-Image /AnalyzeComponentStore
```

---
id: win-int-windows-defender-filter-drivers-fltmc
title: Bestandssysteem-minifilterdrivers inspecteren met fltmc
category: windows
subcategory: Diagnostiek en Herstel
description: Inspecteer actieve bestandssysteem-minifilterdrivers zoals Microsoft Defender, EDR-agents en OneDrive met fltmc om trage schijftoegang en filterconflicten op te sporen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Defender, Opslag]
tags: [fltmc, minifilter, filter-driver, wdfilter, onedrive, edr, schijfprestaties, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-sysinternals-procmon-procexp-overzicht, windows-resource-monitor-resmon-gebruik, win-int-ntfs-mft-usn-journal-basis]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer het openen van bestanden, compileren van code of starten van applicaties merkbaar traag is terwijl de SSD weinig belasting toont, ligt de oorzaak regelmatig in de bestandssysteem-filterstack. Antivirusscanners, EDR-agents, encryptiesoftware en OneDrive haken via minifilterdrivers in op elke lees- en schrijfactie. Met `fltmc` breng je deze drivers binnen enkele seconden in kaart.

## Minifilters en Altitude-bereiken

De Windows Filter Manager (`FltMgr.sys`) plaatst minifilterdrivers in een vaste volgorde op basis van hun **Altitude** (hoogte). Een hogere altitude zit dichter bij de applicatie; een lagere altitude dichter bij het bestandssysteem (NTFS).

| Filterdriver | Onderdeel / Product | Typisch Altitude-bereik | Functie |
| --- | --- | --- | --- |
| `WdFilter` | Microsoft Defender Antivirus | `328010` (FSFilter Anti-Virus) | Real-time scannen van bestanden bij openen en schrijven |
| `cldflt` | Windows Cloud Files (OneDrive) | `180451` (FSFilter HSM) | Files On-Demand placeholders downloaden bij toegang |
| `bindflt` | Windows Bind Filter | `409800` (FSFilter Virtualization) | Bestandssysteemvirtualisatie voor containers en MSIX |
| `luafv` | UAC File Virtualization | `135000` (FSFilter Virtualization) | Virtualisatie voor verouderde niet-UAC applicaties |
| `storqosflt` | Storage QoS Filter | `244000` (FSFilter Copy Protection / QoS) | I/O-bandbreedtebeheer voor opslag |

## Stappenplan en commando's

Start een verhoogde Opdrachtprompt of PowerShell-sessie en toon alle geladen minifilterdrivers gesorteerd op hun altitude.

```cmd admin
fltmc filters
```

Bekijk vervolgens exact welke minifilter-instanties actief gekoppeld zijn aan station `C:` om te zien welke filters daadwerkelijk op de systeemschijf meelezen.

```cmd admin
fltmc instances -v C:
```

Controleer welke volumes door de Filter Manager worden beheerd en welk bestandssysteem ze gebruiken.

```cmd admin
fltmc volumes
```

Wil je weten bij welke leverancier of welk `.sys`-bestand een onbekende filterdriver hoort, vraag dan de driverdetails op via PowerShell.

```powershell safe
# Details van een specifieke filterdriver (bijv. WdFilter) opvragen
Get-CimInstance -ClassName Win32_SystemDriver | Where-Object { $_.Name -eq 'WdFilter' } |
    Select-Object Name, DisplayName, State, StartMode, PathName
```

## Voorbeeld

Hieronder zie je voorbeelduitvoer van `fltmc filters` op een zakelijke Windows 11-werkplek.

```text output
Filter Name                     Num Instances    Altitude    Frame
==============================  =============  ============  =====
bindflt                                 1       409800         0
WdFilter                                5       328010         0
storqosflt                              0       244000         0
wcifs                                   0       189900         0
CldFlt                                  2       180451         0
FileCrypt                               0       141100         0
luafv                                   1       135000         0
```

In deze uitvoer zijn `WdFilter` en `CldFlt` actief op meerdere volumes. Zie je hier twee verschillende antivirus- of EDR-filters in het bereik `320000-329999` (bijvoorbeeld `WdFilter` én een verouderde derde-partij scanner), dan is een scannerconflict zeer waarschijnlijk de oorzaak van trage bestandstoegang.

## Veelvoorkomende fouten

- **`fltmc` uitvoeren zonder administratorrechten**: zonder verhoogde rechten retourneert `fltmc` fout `0x80070005` (Toegang geweigerd).
- **Direct een filter ontladen met `fltmc unload` op productie-endpoints**: het handmatig ontladen van een antivirus- of EDR-filter kan door tamper protection worden geblokkeerd of een beveiligingsalert veroorzaken. Gebruik `fltmc` primair voor diagnose en pas beleid aan via Defender/Intune of de EDR-console.
- **Process Monitor vergeten bij diepere analyse**: `fltmc` toont wélke filters actief zijn, maar niet welk pad of proces de vertraging veroorzaakt. Combineer `fltmc` met Process Monitor (`Duration`-kolom) om het exacte knelpunt te vinden.

## Controle achteraf

Controleer na het verwijderen van een conflicterende beveiligingsagent of het aanpassen van beleid opnieuw met `fltmc filters` of alleen de gewenste minifilters geladen zijn.

```cmd admin
fltmc filters
```

---
id: win-int-prefetch-superfetch-sysmain-ssd
title: Werking van SysMain (Superfetch) en Prefetch op moderne NVMe SSD-systemen
category: windows
subcategory: Windows 11 Beheer
description: Begrijp hoe SysMain en Prefetch werken op Windows 11 met NVMe SSD's, controleer de actuele configuratie en voorkom onnodige registertweaks.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Opslag, Services]
tags: [sysmain, superfetch, prefetch, nvme, ssd, geheugenbeheer, prestaties, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-client-schijfprestaties-trim-ssd-defrag, win-int-virtual-memory-commit-working-set, win-int-svchost-service-groepering-geheugen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op internet circuleren nog steeds oude adviezen om de service **SysMain** (voorheen Superfetch) en **Prefetch** uit te schakelen zodra een pc een SSD heeft. Die adviezen stammen uit het tijdperk van Windows 7 en vroege SSD's. In dit artikel leer je wat SysMain en Prefetch vandaag de dag doen op Windows 10 en Windows 11 met een NVMe SSD, en wanneer je wel of juist niet moet ingrijpen.

## Hoe Prefetch en SysMain samenwerken

Windows gebruikt geheugen- en opstartoptimalisaties om veelgebruikte applicaties sneller te laden. Moderne Windows-versies herkennen automatisch het schijftype (HDD versus SSD) en passen het gedrag daarop aan.

| Onderdeel | Locatie / Service | Functie op Windows 10/11 | Gedrag op NVMe SSD |
| --- | --- | --- | --- |
| Prefetch | `C:\Windows\Prefetch` (`.pf`-bestanden) | Registreert welke bestanden een app bij het starten leest voor snellere volgende starts | Blijft licht actief; verwaarloosbare schrijfbelasting op moderne SSD's |
| SysMain | Service `SysMain` (voorheen Superfetch) | Laadt veelgebruikte app-pagina's proactief in Standby-RAM en ondersteunt app-prelaunching | Automatisch geoptimaliseerd; veroorzaakt op gezonde NVMe-systemen nauwelijks I/O-belasting |
| EnablePrefetcher | Register `PrefetchParameters` | Waarde `3` = standaard (app + boot), `0` = uitgeschakeld | Standaard op `3` laten staan |
| Standby-geheugen | Taakbeheer -> Gecached | RAM-cache waarin SysMain gegevens klaarzet | Wordt direct vrijgegeven zodra een applicatie actief RAM nodig heeft |

## Stappenplan en commando's

Controleer eerst of Windows de systeemschijf correct als SSD herkent.

```powershell safe
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, BusType, HealthStatus
```

Controleer de status en het opstarttype van de `SysMain`-service.

```powershell safe
Get-Service -Name 'SysMain' | Select-Object Name, DisplayName, Status, StartType
```

Lees de huidige Prefetch-registerwaarden uit en bekijk of Windows recente `.pf`-bestanden bijhoudt in `C:\Windows\Prefetch`.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Memory Management\PrefetchParameters' |
    Select-Object EnablePrefetcher, EnableSuperfetch
```

```powershell change admin
# Aantal en meest recente Prefetch-bestanden bekijken (vereist adminrechten)
Get-ChildItem -Path 'C:\Windows\Prefetch' -Filter '*.pf' |
    Sort-Object LastWriteTime -Descending | Select-Object -First 5 Name, Length, LastWriteTime
```

## Voorbeeld

Hieronder zie je voorbeelduitvoer van de controles op een standaard Windows 11-laptop met NVMe SSD.

```text output
FriendlyName            MediaType BusType HealthStatus
============            ========= ======= ============
Samsung MZVL2512HCJQ    SSD       NVMe    Healthy

Name    DisplayName Status  StartType
====    =========== ======  =========
SysMain SysMain     Running Automatic
```

De NVMe SSD wordt correct herkend als `SSD` en `SysMain` draait normaal op de achtergrond zonder dat handmatige registerwijzigingen nodig zijn.

## Veelvoorkomende fouten

- **SysMain preventief uitschakelen op elke SSD-werkplek**: het uitschakelen van SysMain bespaart op moderne NVMe-systemen geen merkbare levensduur (TBW), maar kan er wel voor zorgen dat grote applicaties zoals Office of browsers trager koud opstarten.
- **Handmatig de map `C:\Windows\Prefetch` leegmaken om "de pc sneller te maken"**: Windows moet direct alle `.pf`-bestanden opnieuw opbouwen, waardoor applicaties de eerste keren juist langzamer starten.
- **100% schijfbelasting altijd toeschrijven aan SysMain**: als een systeem met NVMe SSD toch langdurig 100% schijfgebruik toont, controleer dan eerst met Broncontrole (`resmon.exe`) of het echt `SysMain` is of dat Windows Update, een defecte SSD-firmware of een antivirusscan de oorzaak is.

## Controle achteraf

Als je `SysMain` tijdelijk hebt gestopt tijdens een storingstest op een traag systeem, zet de service daarna weer terug op automatisch en controleer of deze draait.

```powershell change admin
Set-Service -Name 'SysMain' -StartupType Automatic
Start-Service -Name 'SysMain'
Get-Service -Name 'SysMain' | Select-Object Name, Status, StartType
```
