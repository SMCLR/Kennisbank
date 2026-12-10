---
id: windows-omgevingsvariabelen-path-beheren
title: Omgevingsvariabelen en PATH beheren in Windows
category: windows
subcategory: Systeembeheer
description: Uitleg en commando's voor het bekijken, toevoegen en opschonen van gebruikers- en systeemomgevingsvariabelen en de PATH-variabele in Windows.
kind: procedure
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: beginner
tech: [Windows, PowerShell, CMD, Registry]
tags: [omgevingsvariabelen, environment variables, path, setx, sysdm.cpl, gebruikersvariabelen, systeemvariabelen, powershell, cmd, register, cli, systeembeheer]
wp: [B1-K1-W2, B1-K2-W1]
related: [cmd-basiscommandos-naslag, windows-geavanceerde-systeeminstellingen-wisselbestand-pagefile, services-processen-beheren, gpupdate-gpresult]
status: general
errorcodes: []
source: Microsoft Learn - Environment Variables | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_environment_variables | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik omgevingsvariabelen wanneer programma's, scripts of CLI-tools (zoals Python, Git of Sysinternals) zonder volledig pad vanuit CMD of PowerShell bereikbaar moeten zijn, of wanneer applicaties configuratiewaarden uit systeem- of gebruikersvariabelen lezen.

## Scopes en opslaglocaties

Windows kent drie niveaus (scopes) voor omgevingsvariabelen. De effectieve `PATH`-variabele van een terminal is de samenvoeging van `Machine` (systeem) gevolgd door `User` (gebruiker).

| Scope | PowerShell-doel | Registerlocatie | Blijvend | Rechten nodig |
| --- | --- | --- | --- | --- |
| Proces (sessie) | `Process` | Alleen in RAM | Nee | Standaardgebruiker |
| Gebruiker | `User` | `HKCU\Environment` | Ja | Standaardgebruiker |
| Systeem | `Machine` | `HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment` | Ja | Administrator |

## Omgevingsvariabelen bekijken en aanpassen

Via de grafische interface open je het venster snel met `sysdm.cpl` (tabblad Geavanceerd → Omgevingsvariabelen) of rechtstreeks met `rundll32.exe sysdm.cpl,EditEnvironmentVariables`. In PowerShell bekijk je variabelen zonder iets te wijzigen:

```powershell safe
# Alle huidige omgevingsvariabelen tonen
Get-ChildItem Env: | Sort-Object Name

# Elke map in PATH op een eigen regel weergeven
$env:Path -split ';' | Where-Object { $_ -ne '' }

# Specifiek de permanente Machine-PATH uitlezen uit het register
[System.Environment]::GetEnvironmentVariable('Path', 'Machine') -split ';'
```

Voor het veilig en blijvend toevoegen van een map aan de systeem-`PATH` gebruik je de .NET-methode `[System.Environment]::SetEnvironmentVariable`, omdat deze geen tekenlimiet van 1024 tekens heeft en de bestaande waarde niet afkapt:

```powershell change admin
# Veilig een nieuwe map aan de systeem-PATH toevoegen (voorkomt duplicaten)
$nieuweMap = 'C:\Tools\Sysinternals'
$huidigPad = [System.Environment]::GetEnvironmentVariable('Path', 'Machine')
$mappen = $huidigPad -split ';' | Where-Object { $_ -ne '' }

if ($mappen -notcontains $nieuweMap) {
    $nieuwPad = ($mappen + $nieuweMap) -join ';'
    [System.Environment]::SetEnvironmentVariable('Path', $nieuwPad, 'Machine')
}
```

> [!VERIFIEER] Het oudere CMD-commando `setx` kapt waarden af op 1024 tekens en kan een lange `PATH`-variabele onherstelbaar inkorten. Controleer bij oudere Windows-versies ook of de totale lengte van `PATH` binnen de geldende limieten blijft.

## Voorbeeld

Op werkstation `PC-WS01.contoso.local` wordt `C:\Tools\Sysinternals` aan de systeem-`PATH` toegevoegd en in een nieuwe PowerShell-sessie gecontroleerd of `procexp64.exe` direct vindbaar is.

```text output
PS C:\Users\beheerder> [System.Environment]::GetEnvironmentVariable('Path', 'Machine') -split ';'
C:\Windows\system32
C:\Windows
C:\Windows\System32\Wbem
C:\Windows\System32\WindowsPowerShell\v1.0\
C:\Tools\Sysinternals

PS C:\Users\beheerder> Get-Command procexp64.exe | Select-Object Name, Source

Name          Source
----          ------
procexp64.exe C:\Tools\Sysinternals\procexp64.exe
```

## Veelvoorkomende fouten

- **Terminal niet opnieuw openen**: Nieuwe of aangepaste permanente variabelen worden niet automatisch geladen in al geopende CMD- of PowerShell-vensters; open altijd een nieuw venster.
- **Gebruik van `setx PATH "%PATH%;..."`**: Naast de 1024-tekenlimiet schrijft `%PATH%` de samengevoegde Machine- en User-PATH terug naar één scope, waardoor paden dubbel worden opgeslagen.
- **Verkeerde scope kiezen**: Een variabele onder `User` is onzichtbaar voor Windows-services of andere gebruikers op hetzelfde systeem; gebruik `Machine` voor gedeelde tools.
- **Verwijzen naar het uitvoerbare bestand in plaats van de map**: In `PATH` hoort alleen het mappad (zoals `C:\Tools\Sysinternals`), nooit het volledige bestandspad inclusief `.exe`.

## Controle achteraf

Open een nieuw PowerShell-venster en verifieer zowel de ingeladen `PATH`-lijst als de vindbaarheid van de tool:

```powershell safe
# Controleer of de map aanwezig is in de actieve sessie en het register
$env:Path -split ';' | Select-String -SimpleMatch 'C:\Tools\Sysinternals'
Get-Command procexp64.exe -ErrorAction SilentlyContinue
```
---
id: windows-betrouwbaarheidsgeschiedenis-reliability-monitor
title: Betrouwbaarheidsgeschiedenis (Reliability Monitor) analyseren
category: windows
subcategory: Diagnostiek & Herstel
description: Stappenplan om met Windows Betrouwbaarheidsgeschiedenis applicatiecrashes, Windows-fouten en recente wijzigingen op een tijdlijn te analyseren.
kind: troubleshooting
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: beginner
tech: [Windows, Reliability Monitor, PowerShell, CIM]
tags: [betrouwbaarheidsgeschiedenis, reliability monitor, perfmon, stabiliteitsindex, crash analyse, bsod, applicatiefouten, cim, win32_reliabilityrecords, diagnostiek, troubleshooting]
wp: [B1-K3-W1, B1-K3-W2]
related: [event-viewer-get-winevent-wevtutil, wsrv-troubleshoot-sfc-dism-component-store, services-processen-beheren, windows-geavanceerde-systeeminstellingen-wisselbestand-pagefile]
status: practice
errorcodes: []
source: Microsoft Learn - Win32_ReliabilityRecords Class | https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-reliabilityrecords | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Betrouwbaarheidsgeschiedenis (Reliability Monitor) als snelle eerste stap bij instabiele werkstations of servers. In plaats van direct duizenden logregels in Logboeken (Event Viewer) door te spitten, zie je op één tijdlijn het verband tussen recente updates, stuurprogramma's en plotselinge crashes.

## Overzicht van categorieën en stabiliteitsindex

Windows berekent dagelijks een stabiliteitsindex tussen `1` (zeer instabiel) en `10` (stabiel) over de afgelopen 28 dagen. Recente kritieke fouten wegen zwaarder mee dan oudere gebeurtenissen.

| Categorie | Betekenis | Voorbeelden | Invloed op index |
| --- | --- | --- | --- |
| Kritieke gebeurtenissen | Onverwachte uitval of crash | BSOD, onverwachte herstart, applicatiecrash | Verlaagt score direct |
| Waarschuwingen | Mislukte wijziging zonder crash | Mislukte Windows Update of driverinstallatie | Beperkte invloed |
| Informatiegebeurtenissen | Succesvolle systeemwijziging | Geïnstalleerde update, nieuwe software of driver | Geen verlaging (wel correlatie) |
| Overige fouten | Overige stabiliteitsmeldingen | Dienst onverwacht gestopt | Variabel |

## Reliability Monitor openen en via PowerShell uitlezen

Start de grafische weergave via Win+R met het commando `perfmon /rel`, of via Configuratiescherm → Beveiliging en onderhoud → Onderhoud → Betrouwbaarheidsgeschiedenis weergeven. Klik op een specifieke dag en kies onderaan **Technische details weergeven** voor de foutmodule, foutcode en bestandsnaam.

Voor beheer op afstand of snelle export in een ticket gebruik je CIM-klassen in PowerShell:

```powershell safe
# Meest recente stabiliteitsindex (1 tot 10) opvragen
Get-CimInstance -ClassName Win32_ReliabilityStabilityMetrics |
    Select-Object -First 5 TimeGenerated, SystemStabilityIndex

# Laatste 10 betrouwbaarheidsgebeurtenissen filteren op crashes en fouten
Get-CimInstance -ClassName Win32_ReliabilityRecords |
    Select-Object -First 10 TimeGenerated, SourceName, ProductName, Message |
    Format-Table -AutoSize
```

Wil je het volledige overzicht delen met tweedelijnsbeheer, klik dan in `perfmon /rel` op **Betrouwbaarheidsgeschiedenis opslaan** om een XML-rapport te exporteren.

> [!VERIFIEER] Op Windows Server-edities is de onderliggende Reliability Analysis Component (`RacTask`) standaard soms uitgeschakeld of leeg tot de taak via Taakplanner of beleid wordt geactiveerd. Controleer per Windows-versie of de geplande taak actief is.

## Voorbeeld

Op werkstation `PC-ADMIN02.contoso.local` meldt een gebruiker dagelijkse vastlopers sinds een recente update. De beheerder leest de laatste betrouwbaarheidsrecords uit en ziet een duidelijke correlatie met een nieuw geïnstalleerde printerdriver.

```text output
TimeGenerated        SourceName                       ProductName        Message
-------------        ----------                       -----------        -------
02-12-2026 09:14:22  Application Error                Spooler SubSystem  Faulting module name: prndrv64.dll, Exception code: 0xc0000005
01-12-2026 16:41:05  Application Error                Spooler SubSystem  Faulting module name: prndrv64.dll, Exception code: 0xc0000005
01-12-2026 14:10:11  Microsoft-Windows-WindowsUpdate  Contoso PrintDrv   Installation Successful: Windows successfully installed the update.
```

## Veelvoorkomende fouten

- **Alleen naar de grafiek kijken**: De lijn toont de trend, maar de werkelijke oorzaak (zoals `Faulting module name` of `BugcheckCode`) staat pas in de technische details of in `Win32_ReliabilityRecords`.
- **Direct na een crash een lege dag zien**: De gegevens worden periodiek verwerkt door de geplande taak `RacTask`; bij een gloednieuwe crash kan het even duren voordat de gebeurtenis zichtbaar is.
- **Geen correlatie leggen met informatiegebeurtenissen**: Een groene of blauwe informatiemelding (driver- of software-installatie) op dezelfde of voorafgaande dag is vaak de directe aanleiding voor rode fouten erna.
- **Reliability Monitor verwarren met volledig logboekbeheer**: Voor netwerk-, aanmeld- of beveiligingsfouten blijft Logboeken (Event Viewer) noodzakelijk.

## Controle achteraf

Controleer na het terugdraaien van een foutieve update of driver of de geplande analysetaak goed draait en of de stabiliteitsindex weer oploopt zonder nieuwe kritieke meldingen:

```powershell safe
# Controleer de status van RacTask en recente fouten van de laatste 24 uur
Get-ScheduledTask -TaskName 'RacTask' | Select-Object TaskName, State
Get-CimInstance -ClassName Win32_ReliabilityRecords |
    Where-Object { $_.TimeGenerated -gt (Get-Date).AddHours(-24) } |
    Select-Object TimeGenerated, SourceName, Message
```
---
id: windows-chkdsk-bestandssysteem-controleren
title: Bestandssysteem en schijf controleren met CHKDSK
category: windows
subcategory: Opslag & Bestandssystemen
description: Handleiding voor het veilig controleren en herstellen van NTFS-bestandssystemen en beschadigde sectoren met chkdsk en Repair-Volume.
kind: command
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, NTFS, CMD, PowerShell]
tags: [chkdsk, check disk, ntfs, repair-volume, bad sectors, bestandssysteem, schijfcontrole, dirty bit, fsutil, opslag, schijfherstel, troubleshooting]
wp: [B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [wsrv-troubleshoot-sfc-dism-component-store, windows-diskpart-schijfbeheer, event-viewer-get-winevent-wevtutil, windows-opstartproblemen-bcdedit-winre]
status: official
errorcodes: []
source: Microsoft Learn - chkdsk Command Reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/chkdsk | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `chkdsk` (of de PowerShell-cmdlet `Repair-Volume`) wanneer een Windows-volume bestandssysteemfouten meldt, bestanden onleesbaar zijn, de NTFS-dirty bit is gezet na een stroomuitval of wanneer Event Viewer fouten rapporteert op een partitie.

## Belangrijkste CHKDSK-parameters

Begin altijd met een alleen-lezen controle of online scan voordat je een ingrijpende offline reparatie inplant.

| Parameter | Werking | Offline vergrendeling nodig | Wanneer gebruiken |
| --- | --- | --- | --- |
| Geen parameter | Alleen-lezen controle van metagegevens | Nee | Eerste snelle diagnose zonder wijzigingen |
| `/scan` | Online scan op NTFS-volumes | Nee | Productiesystemen zonder downtime controleren |
| `/f` | Herstelt logische fouten in het bestandssysteem | Ja (bij `C:` na herstart) | Na stroomuitval of gedetecteerde NTFS-fouten |
| `/r` | Omvat `/f`, zoekt beschadigde sectoren en leest data uit | Ja | Vermoeden van fysieke leesfouten (duurt lang) |
| `/x` | Ontkoppelt volume eerst en voert `/f` uit | Ja | Datavolumes zoals `D:` direct vrijgeven |
| `/spotfix` | Herstelt alleen fouten gevonden door `/scan` | Kort (bij herstart) | Minimale downtime na een online `/scan` |

## Uitvoeren via CMD en PowerShell

Controleer eerst of Windows het volume als beschadigd (`dirty`) heeft gemarkeerd en start een veilige controle zonder schrijfoperaties:

```cmd safe
fsutil dirty query C:
chkdsk C:
```

Voor het online scannen of daadwerkelijk herstellen van een volume gebruik je een verhoogde opdrachtprompt (Administrator) of PowerShell:

```cmd change admin
REM Online scan op systeemvolume zonder herstart (alleen NTFS)
chkdsk C: /scan

REM Logische bestandssysteemfouten herstellen op datavolume D:
chkdsk D: /f
```

Met PowerShell voer je dezelfde controles overzichtelijk uit via `Repair-Volume`:

```powershell change admin
# Alleen scannen zonder herstelactie (vergelijkbaar met chkdsk /scan)
Repair-Volume -DriveLetter C -Scan

# Alleen eerder gevonden fouten kort offline herstellen
Repair-Volume -DriveLetter C -SpotFix
```

> [!VERIFIEER] Opties zoals `/scan` en `/spotfix` werken uitsluitend op NTFS-volumes (niet op FAT32 of exFAT). Op moderne SSD's biedt `/r` meestal weinig meerwaarde ten opzichte van `/f` en kan het onnodige schrijfbelasting veroorzaken; controleer schijfgezondheid op SSD's primair via SMART (`Get-PhysicalDisk`).

## Voorbeeld

Op server `SRV-01.contoso.local` wordt een online scan uitgevoerd op datavolume `D:` na een onverwachte herstart.

```text output
C:\Windows\System32>chkdsk D: /scan
The type of the file system is NTFS.
Volume label is Data.

Stage 1: Examining basic file system structure ...
  148224 file records processed.
File verification completed.
  0 large file records processed.
  0 bad file records processed.

Stage 2: Examining file name linkage ...
  182910 index entries processed.
Index verification completed.

Stage 3: Examining security descriptors ...
Security descriptor verification completed.

Windows has scanned the file system and found no problems.
No further action is required.
```

## Veelvoorkomende fouten

- **Direct `chkdsk /r` starten zonder back-up**: Bij een fysiek falende harde schijf kan de intensieve sectorscan de schijf definitief laten uitvallen; maak eerst een back-up van kritieke data.
- **CHKDSK tijdens het opstarten afbreken**: Een harde reset tijdens het herschrijven van NTFS-metagegevens vergroot de kans op onherstelbaar gegevensverlies.
- **Vergeten dat `C:` pas na herstart hersteld kan worden**: `chkdsk C: /f` vraagt om bevestiging (`Y`) om de controle bij de volgende boot uit te voeren en herstelt dus niets zolang Windows actief blijft.
- **Uitvoer na herstart niet controleren**: De schermuitvoer tijdens boot verdwijnt snel; bekijk altijd het bijbehorende logboekitem in Event Viewer.

## Controle achteraf

Verifieer na afronding dat de dirty bit schoon is en lees het CHKDSK-rapport van de laatste herstart uit via Logboeken:

```powershell safe
fsutil dirty query C:
Get-WinEvent -FilterHashtable @{LogName='Application'; ProviderName='Microsoft-Windows-Wininit'; Id=1001} -MaxEvents 1 |
    Select-Object TimeCreated, Message
```
---
id: windows-snel-opstarten-fast-startup-uitschakelen
title: Snel opstarten (Fast Startup) beheren en uitschakelen
category: windows
subcategory: Energie & Opstarten
description: Uitleg over de werking van Windows Snel opstarten en hoe je Fast Startup via Configuratiescherm, PowerShell, register of GPO uitschakelt.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Group Policy, Registry]
tags: [snel opstarten, fast startup, hiberboot, powercfg, hiberfil.sys, hybrid shutdown, wake-on-lan, dual-boot, gpo, register, energiebeheer]
wp: [B1-K1-W2, B1-K2-W1, B1-K3-W2]
related: [windows-opstartproblemen-bcdedit-winre, gpupdate-gpresult, windows-betrouwbaarheidsgeschiedenis-reliability-monitor, windows-geavanceerde-systeeminstellingen-wisselbestand-pagefile]
status: practice
errorcodes: []
source: Microsoft Learn - Fast Startup and Wake-on-LAN Behavior | https://learn.microsoft.com/en-us/troubleshoot/windows-client/deployment/wake-on-lan-feature | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Schakel Snel opstarten (Fast Startup / Hiberboot) uit wanneer werkstations problemen geven met Wake-on-LAN (WoL), Windows-updates niet volledig worden toegepast bij afsluiten, randapparatuur of drivers vastlopen na hervatting, of wanneer een systeem in dual-boot met Linux draait.

## Verschil tussen afsluitmethoden

Bij Snel opstarten sluit Windows alle gebruikerssessies af, maar schrijft de status van de Windows-kernel en geladen drivers naar `C:\hiberfil.sys` (hybride afsluiten). Bij de volgende start wordt dat bestand ingelezen in plaats van een schone kernelstart.

| Actie | Kernelstatus | Gebruikt `hiberfil.sys` | Effect op updates, WoL en dual-boot |
| --- | --- | --- | --- |
| Afsluiten (Fast Startup AAN) | Bewaard op schijf (S4) | Ja | WoL werkt vaak niet; NTFS blijft vergrendeld in dual-boot |
| Afsluiten (Fast Startup UIT) | Volledig afgesloten (S5) | Nee | Schone start; betrouwbaarder voor WoL en dual-boot |
| Opnieuw opstarten (Restart) | Altijd volledig herstart | Nee | Past updates en driverwijzigingen altijd volledig toe |

## Snel opstarten uitschakelen

Via de GUI ga je naar `powercfg.cpl` → **Het gedrag van de aan/uit-knoppen bepalen** → **Instellingen wijzigen die momenteel niet beschikbaar zijn** → vink **Snel opstarten inschakelen (aanbevolen)** uit en sla op.

Voor scripts en gestandaardiseerd beheer zet je de registerwaarde `HiberbootEnabled` op `0`:

```powershell change admin
# Snel opstarten uitschakelen via het register (Sluimerstand blijft bruikbaar)
$pad = 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Power'
Set-ItemProperty -Path $pad -Name 'HiberbootEnabled' -Value 0 -Type DWord
```

Wanneer Sluimerstand (Hibernate) op desktops helemaal niet nodig is, kun je die functie volledig uitschakelen (dit schakelt direct ook Fast Startup uit en verwijdert `hiberfil.sys`):

```cmd change admin
powercfg /h off
```

In een Active Directory-domein (`contoso.local`) beheer je dit centraal via Group Policy:
`Computerconfiguratie` → `Beheersjablonen` → `Systeem` → `Afsluiten` → **Gebruik van snel opstarten vereisen** instellen op **Uitgeschakeld** (of via Group Policy Preferences het registeritem `HiberbootEnabled = 0` pushen).

> [!VERIFIEER] Het uitschakelen van de GPO-instelling "Gebruik van snel opstarten vereisen" verhindert niet altijd dat een gebruiker de optie lokaal inschakelt, afhankelijk van de Windows-versie; gebruik in strikte domeinomgevingen bij voorkeur een Group Policy Preference op `HiberbootEnabled` met waarde `0` en controleer het effect op een testwerkstation.

## Voorbeeld

Op werkstation `PC-LAB04.contoso.local` werkte Wake-on-LAN vanuit het beheernetwerk `10.20.10.5` niet na het afsluiten. De beheerder schakelt `HiberbootEnabled` uit en controleert de nieuwe status.

```text output
PS C:\Windows\system32> Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Power' -Name HiberbootEnabled

HiberbootEnabled : 0
PSPath           : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\Session Manager\Power
PSChildName      : Power

PS C:\Windows\system32> (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
woensdag 2 december 2026 10:12:08
```

## Veelvoorkomende fouten

- **Denken dat 'Afsluiten' een volledige herstart geeft**: Met Fast Startup ingeschakeld blijft de systeem-uptime in Taakbeheer doorlopen en worden kernel- of driverproblemen meegenomen naar de volgende dag.
- **`powercfg /h off` blind toepassen op laptops**: Hiermee verdwijnt ook de normale Sluimerstand, waardoor laptops met lege accu hun open werk niet meer kunnen wegschrijven.
- **Lokaal aanpassen terwijl een GPO actief is**: Na `gpupdate /force` of een herstart kan beleid de registerinstelling weer overschrijven.
- **Dual-boot Windows-schijf mounten in Linux**: Zolang Fast Startup aan staat, blijft het NTFS-volume gemarkeerd als in gebruik en weigert Linux schrijfbevoegdheid om dataverlies te voorkomen.

## Controle achteraf

Controleer de registerwaarde, beschikbare slaapstanden en na een afsluit- en opstartcyclus of `LastBootUpTime` actueel is:

```powershell safe
Get-ItemPropertyValue -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Power' -Name 'HiberbootEnabled'
powercfg /a
(Get-CimInstance -ClassName Win32_OperatingSystem).LastBootUpTime
```
---
id: windows-geavanceerde-systeeminstellingen-wisselbestand-pagefile
title: Geavanceerde systeeminstellingen en wisselbestand (pagefile) beheren
category: windows
subcategory: Prestaties & Geheugen
description: Richtlijnen en commando's voor het configureren van virtueel geheugen, het wisselbestand (pagefile.sys) en crashdumps via Geavanceerde systeeminstellingen en PowerShell.
kind: procedure
platform: Windows 10/11 & Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PowerShell, Virtueel Geheugen, CIM]
tags: [wisselbestand, pagefile, pagefile.sys, virtueel geheugen, virtual memory, sysdm.cpl, crashdump, prestaties, ram, geheugenbeheer, systeeminstellingen]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-omgevingsvariabelen-path-beheren, windows-betrouwbaarheidsgeschiedenis-reliability-monitor, windows-chkdsk-bestandssysteem-controleren, services-processen-beheren]
status: general
errorcodes: []
source: Microsoft Learn - Introduction to the Page File | https://learn.microsoft.com/en-us/troubleshoot/windows-client/performance/introduction-to-the-page-file | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheer het wisselbestand (`pagefile.sys`) via Geavanceerde systeeminstellingen wanneer een systeem te weinig virtueel geheugen (commit limit) heeft, een server schijfruimte op `C:` tekortkomt, of wanneer crashdumps na een BSOD betrouwbaar moeten worden vastgelegd.

## Richtlijnen voor configuratie en crashdumps

Windows gebruikt het wisselbestand niet alleen als uitbreiding van fysiek RAM, maar ook om bij een systeemcrash geheugendumps weg te schrijven. In de meeste situaties is automatisch beheer de veiligste standaard.

| Configuratie | Aanbevolen gebruik | Crashdumps mogelijk | Aandachtspunt |
| --- | --- | --- | --- |
| Automatisch beheerd door systeem | Standaard voor clients en servers | Ja | Past grootte dynamisch aan op basis van RAM en belasting |
| Handmatig (vaste begin- en maximumgrootte) | Applicatieservers met voorspelbare belasting | Ja (mits groot genoeg) | Voorkomt fragmentatie en plotseling vollopen van `C:` |
| Extra of verplaatst naar tweede volume | Weinig vrije ruimte op `C:` | Beperkt zonder klein `C:`-wisselbestand | Houd minimaal een klein pagefile op `C:` voor minidumps |
| Geen wisselbestand | Zelden aanbevolen | Nee | Risico op vastlopende applicaties bij hoge commit-pieken |

## Wisselbestand bekijken en aanpassen

Open de grafische instellingen via `SystemPropertiesAdvanced.exe` (of `sysdm.cpl` → tabblad **Geavanceerd** → onder **Prestaties** op **Instellingen** → tabblad **Geavanceerd** → **Virtueel geheugen** → **Wijzigen**).

In PowerShell lees je eerst de huidige configuratie en het actuele gebruik veilig uit:

```powershell safe
# Controleer of Windows het wisselbestand automatisch beheert
(Get-CimInstance -ClassName Win32_ComputerSystem).AutomaticManagedPagefile

# Huidig gebruik en toegewezen grootte in MB opvragen
Get-CimInstance -ClassName Win32_PageFileUsage |
    Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage
```

Om op een server handmatig een vaste grootte van 8192 MB in te stellen op `C:\pagefile.sys` (wijziging wordt actief na herstart):

```powershell change admin
# 1. Automatisch beheer uitschakelen
$cs = Get-CimInstance -ClassName Win32_ComputerSystem
Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $false }

# 2. Bestaande instelling aanpassen naar 8192 MB begin- en maximumgrootte
$pf = Get-CimInstance -ClassName Win32_PageFileSetting -Filter "Name='C:\\pagefile.sys'"
if ($pf) {
    Set-CimInstance -InputObject $pf -Property @{ InitialSize = 8192; MaximumSize = 8192 }
} else {
    New-CimInstance -ClassName Win32_PageFileSetting -Property @{
        Name        = 'C:\pagefile.sys'
        InitialSize = 8192
        MaximumSize = 8192
    }
}
```

> [!VERIFIEER] De exacte minimumgrootte van het wisselbestand voor een kern- of volledige geheugendump hangt af van de Windows-versie, het geïnstalleerde RAM en het gekozen dumptype onder Opstart- en herstelinstellingen. De oude vuistregel van `1,5x RAM` is niet langer universeel verplicht.

## Voorbeeld

Op applicatieserver `SRV-01.contoso.local` (16 GB RAM) controleert de beheerder na een herstart of het handmatig ingestelde wisselbestand van 8192 MB actief is en hoeveel piekbelasting er optreedt.

```text output
PS C:\Windows\system32> Get-CimInstance -ClassName Win32_PageFileUsage | Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage

Name            AllocatedBaseSize CurrentUsage PeakUsage
----            ----------------- ------------ ---------
C:\pagefile.sys              8192          412      1248
```

## Veelvoorkomende fouten

- **Wisselbestand volledig uitschakelen bij veel RAM**: Zelfs met 32 GB of 64 GB RAM kunnen applicaties veel virtueel geheugen reserveren (commit charge) en gaan BSOD-crashdumps verloren zonder pagefile.
- **Herstart vergeten na het verkleinen of verplaatsen**: Wijzigingen aan het wisselbestand worden doorgaans pas volledig actief na een herstart van Windows.
- **Te krappe vaste maximumgrootte instellen**: Als `PeakUsage` structureel tegen `AllocatedBaseSize` aanloopt, treden foutmeldingen over onvoldoende geheugen op (Event ID 2004, `Resource-Exhaustion-Detector`).
- **Pagefile op een verwijderbare of trage schijf plaatsen**: Plaats `pagefile.sys` altijd op een interne, snelle vaste schijf (bij voorkeur SSD/NVMe) die bij het opstarten direct beschikbaar is.

## Controle achteraf

Verifieer na de herstart de actuele instellingen en of het verborgen systeembestand met de juiste grootte op schijf staat:

```powershell safe
Get-CimInstance -ClassName Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize
Get-CimInstance -ClassName Win32_PageFileUsage | Select-Object Name, AllocatedBaseSize, CurrentUsage, PeakUsage
Get-Item -Path 'C:\pagefile.sys' -Force | Select-Object FullName, Length
```
