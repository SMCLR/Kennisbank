---
id: win-ref-cmd-naar-powershell-vertaling
title: "Spiekbriefje: klassieke CMD-commando's vertaald naar PowerShell"
category: windows
subcategory: PowerShell op de client
description: Overzichtstabel en praktijkvoorbeelden om veelgebruikte CMD-commando's zoals ipconfig, netstat, tasklist, dir en findstr direct om te zetten naar objectgerichte PowerShell-cmdlets.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, CMD]
tags: [cmd, powershell, vertaling, ipconfig, netstat, tasklist, dir, findstr, spiekbriefje, cmdlets]
wp: [B1-K1-W3, P2-K1-W2]
related: [cmd-basiscommandos-naslag, win-ref-systeemmappen-omgevingsvariabelen, win-ref-belangrijkste-logboeken-paden-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel systeembeheerders kennen klassieke opdrachtpromptcommando's zoals `ipconfig`, `netstat`, `tasklist` en `findstr` uit hun hoofd. Deze oudere hulpprogramma's leveren echter platte tekst terug, waardoor filteren, sorteren en automatiseren lastig zijn. PowerShell-cmdlets retourneren gestructureerde .NET-objecten die je direct kunt doorgeven via de pijplijn (`|`) naar `Where-Object`, `Sort-Object` of `Export-Csv`. Dit spiekbriefje vertaalt de meest gebruikte CMD-commando's naar hun moderne PowerShell-equivalenten.

## Overzichtstabel CMD naar PowerShell

Gebruik onderstaande tabel als snelle referentie tijdens dagelijks werkplekbeheer en troubleshooting.

| Klassiek CMD-commando | PowerShell-equivalent | Voordeel in PowerShell |
| --- | --- | --- |
| `ipconfig /all` | `Get-NetIPConfiguration -Detailed` | Gestructureerde eigenschappen per netwerkadapter |
| `ipconfig /flushdns` | `Clear-DnsClientCache` | Direct scriptbaar en combineerbaar met `Get-DnsClientCache` |
| `ping <host>` | `Test-Connection <host>` | Retourneert objecten met latentie (`Latency`) en status |
| `nslookup <naam>` | `Resolve-DnsName <naam>` | Ondersteunt expliciete recordtypes zoals `A`, `MX` en `SRV` |
| `netstat -ano` | `Get-NetTCPConnection` | Direct filteren op `State`, `LocalPort` en `OwningProcess` |
| `tasklist` | `Get-Process` | Sorteren op CPU- of geheugengebruik zonder tekstparsing |
| `taskkill /PID <id> /F` | `Stop-Process -Id <id> -Force` | Veiliger testen met `-WhatIf` voorafgaand aan beëindigen |
| `dir /s /a` | `Get-ChildItem -Recurse -Force` | Direct filteren op extensie, grootte (`Length`) en datum |
| `findstr /i "error" *.log` | `Select-String -Path *.log -Pattern "error"` | Levert bestandsnaam, regelnummer en volledige tekstregel |
| `sc query` | `Get-Service` | Eenvoudig combineren met `Where-Object Status -eq Stopped` |
| `systeminfo` | `Get-ComputerInfo` | Gerichte selectie van OS-, BIOS- en hardware-eigenschappen |

## Stappenplan en commando's

In plaats van tekst uit `netstat` en `tasklist` handmatig aan elkaar te koppelen, combineer je in PowerShell direct objecten om te zien welk proces op een poort luistert.

```powershell safe
# Alle luisterende TCP-poorten koppelen aan de bijbehorende procesnaam
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess, @{
    Name       = 'Proces'
    Expression = { (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName }
} | Sort-Object LocalPort | Format-Table -AutoSize
```

Voor het doorzoeken van logbestanden en het inventariseren van netwerkconfiguraties gebruik je vergelijkbare pijplijnen.

```powershell safe
# Equivalent van findstr: zoek foutregels in recente logbestanden
Select-String -Path "C:\Windows\Logs\CBS\CBS.log" -Pattern "Cannot repair" |
    Select-Object -First 5 LineNumber, Line

# Equivalent van ipconfig /all voor actieve adapters met IPv4-adres
Get-NetIPConfiguration | Where-Object { $_.IPv4Address } |
    Select-Object InterfaceAlias, @{N='IPv4';E={$_.IPv4Address.IPAddress}}, @{N='Gateway';E={$_.IPv4DefaultGateway.NextHop}}
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe het PowerShell-equivalent van `netstat -ano` direct leesbare kolommen met gekoppelde procesnamen oplevert.

```text output
LocalAddress LocalPort OwningProcess Proces
------------ --------- ------------- ------
0.0.0.0            135          1048 svchost
0.0.0.0            445             4 System
0.0.0.0           3389          1412 svchost
127.0.0.1         5040          3820 svchost
0.0.0.0           5985             4 System
```

Doordat de uitvoer uit objecten bestaat, kun je dezelfde opdracht zonder tekstbewerking uitbreiden met `| Export-Csv C:\Temp\poorten.csv -NoTypeInformation`.

## Veelvoorkomende fouten

- **CMD-aliassen verwarren met echte cmdlets**: commando's zoals `dir`, `cls` en `copy` werken in PowerShell via ingebouwde aliassen (`Get-ChildItem`, `Clear-Host`, `Copy-Item`), maar accepteren geen CMD-schakelopties zoals `dir /s /b`. Gebruik altijd PowerShell-parameters zoals `-Recurse` en `-Name`.
- **Hoofdlettergevoeligheid overschatten bij `Select-String`**: net als `findstr /i` is `Select-String` standaard hoofdletterongevoelig. Voeg `-CaseSensitive` alleen toe wanneer exacte hoofdletters vereist zijn.
- **Vergeten van `-Force` bij verborgen bestanden**: `Get-ChildItem` toont standaard geen verborgen bestanden of systeembestanden, terwijl `dir /a` dat wel doet. Voeg `-Force` toe om verborgen mappen zoals `AppData` of `ProgramData` te zien.
- **Ontbrekende rechten bij `Get-Process` of `Get-NetTCPConnection`**: zonder verhoogde sessie zijn padgegevens van systeemprocessen leeg; start Windows Terminal als administrator voor volledige procesinformatie.

## Controle achteraf

Controleer in PowerShell welke aliassen aan een bekend CMD-commando zijn gekoppeld en verifieer de beschikbare parameters van de achterliggende cmdlet.

```powershell safe
# Controleer waar bekende CMD-namen in PowerShell naar verwijzen
Get-Alias dir, ls, copy, del, ps | Select-Object Name, ResolvedCommandName

# Bekijk snelle syntaxis van een vervangende cmdlet
Get-Command Get-NetTCPConnection -Syntax
```

---
id: win-ref-sneltoetsen-beheerders-windows11
title: Onmisbare Windows 11-sneltoetsen voor IT-beheerders
category: windows
subcategory: Windows 11 Beheer
description: Praktisch overzicht van de belangrijkste Windows 11-sneltoetsen voor systeembeheerders om beheertools, diagnostiek, schermafbeeldingen en grafisch herstel zonder muis te bedienen.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows 11]
tags: [sneltoetsen, shortcuts, windows 11, win+x, taakbeheer, klembord, snipping tool, dwm, beheer, productiviteit]
wp: [B1-K1-W1, B1-K1-W3]
related: [windows-godmode-beheertools-msc-overzicht, win-ref-cmd-naar-powershell-vertaling, win-ref-nieuwe-werkplek-opleverchecklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens support op afstand of werkplekbeheer op locatie besparen sneltoetsen veel tijd, vooral wanneer het Startmenu traag reageert, een beeldscherm vastloopt of een venster buiten beeld staat. Met een vaste set Windows 11-sneltoetsen open je direct verhoogde beheertools, maak je foutmeldingen inzichtelijk voor tickets en herstart je het grafische stuurprogramma zonder het werkstation te herstarten.

## Belangrijkste sneltoetsen voor beheerders

De onderstaande tabel bundelt de sneltoetsen die bij dagelijkse eerstelijns- en tweedelijnsondersteuning het meeste opleveren.

| Sneltoets | Actie in Windows 11 | Praktische toepassing voor beheerders |
| --- | --- | --- |
| `Win + X` | Opent het Quick Link-menu (beheermenu) | Direct toegang tot Terminal (Admin), Schijfbeheer, Apparaatbeheer en Logboeken |
| `Ctrl + Shift + Esc` | Opent Taakbeheer rechtstreeks | Snel vastgelopen processen beëindigen zonder eerst `Ctrl + Alt + Del` te gebruiken |
| `Win + V` | Opent de Klembordgeschiedenis | Meerdere gekopieerde commando's, foutcodes of IP-adressen hergebruiken |
| `Win + Shift + S` | Start het Knipprogramma-overlay | Direct een schermafbeelding van een foutmelding maken voor de incidentregistratie |
| `Win + Ctrl + Shift + B` | Herstart het beeldschermstuurprogramma | Herstelt een zwart scherm of bevroren bureaublad zonder sessieverlies |
| `Win + R` | Opent het dialoogvenster Uitvoeren | Snel `wt`, `compmgmt.msc`, `ncpa.cpl` of `services.msc` starten |
| `Win + I` | Opent Windows Instellingen | Direct naar Netwerk, Windows Update of Systeem navigeren |
| `Win + L` | Vergrendelt het werkstation direct | Verplichte beveiligingshandeling bij het verlaten van een werkplek |
| `Win + Pause` | Opent Systeem > Info in Instellingen | Snel computernaam, Windows-editie, RAM en processor controleren |
| `Win + E` | Opent Windows Verkenner | Snel toegang tot schijven en netwerkshares |
| `Win + Shift + Pijl-links/rechts` | Verplaatst actief venster naar andere monitor | Haalt snel een venster terug van een losgekoppelde of tweede monitor |

## Stappenplan en commando's

Naast het indrukken van sneltoetsen kun je via PowerShell controleren of handige productiviteitsfuncties zoals de klembordgeschiedenis (`Win + V`) actief zijn en vanuit `Win + R` direct verhoogde sessies openen.

```powershell safe
# Controleer of klembordgeschiedenis (Win + V) voor de huidige gebruiker is ingeschakeld
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Clipboard" -Name EnableClipboardHistory -ErrorAction SilentlyContinue
```

Wil je klembordgeschiedenis op een beheerwerkstation direct inschakelen via PowerShell zonder door de instellingen te klikken, pas dan de gebruikerssleutel aan.

```powershell change
# Klembordgeschiedenis inschakelen voor de huidige gebruiker
New-Item -Path "HKCU:\Software\Microsoft\Clipboard" -Force | Out-Null
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Clipboard" -Name EnableClipboardHistory -Type DWord -Value 1
```

Combineer `Win + X` met een enkele lettertoets voor nog snellere navigatie zonder muis:

```text
Win + X, daarna A   -> Windows Terminal (Admin) openen (Engelse UI; in NL: klik of pijltoetsen)
Win + X, daarna K   -> Schijfbeheer openen (Engelse UI)
Win + R, typ "wt"   -> Windows Terminal starten; druk Ctrl + Shift + Enter voor Admin-rechten
```

## Voorbeeld

Wanneer je de registerwaarde voor klembordgeschiedenis controleert op een geconfigureerde Windows 11-werkplek, krijg je onderstaande uitvoer terug.

```text output
EnableClipboardHistory : 1
PSPath                 : Microsoft.PowerShell.Core\Registry::HKEY_CURRENT_USER\Software\Microsoft\Clipboard
PSParentPath           : Microsoft.PowerShell.Core\Registry::HKEY_CURRENT_USER\Software\Microsoft
PSChildName            : Clipboard
PSProvider             : Microsoft.PowerShell.Core\Registry
```

De waarde `1` bevestigt dat `Win + V` direct de lijst met recent gekopieerde tekstfragmenten en schermafbeeldingen toont.

## Veelvoorkomende fouten

- **`Win + Ctrl + Shift + B` verwarren met een volledige herstart**: deze combinatie reset alleen het grafische stuurprogramma (WDDM); het scherm knippert kort en je hoort een pieptoon, maar openstaande programma's blijven behouden. Als het volledige systeem hangt door een kernelfout, werkt deze toetscombinatie niet.
- **Sneltoetsen worden onderschept in een RDP-sessie**: standaard worden `Win`-toetscombinaties op de lokale pc uitgevoerd. Pas in het RDP-profiel onder *Lokale bronnen > Toetsenbord* de instelling aan naar *Op de externe computer* zodat `Win + X` en `Win + R` in de externe sessie werken.
- **`Win + V` toont niets door bedrijfsbeleid**: in sommige organisaties blokkeert Group Policy of Intune de klembordgeschiedenis vanwege datalekpreventie (`AllowClipboardHistory = 0` onder `HKLM:\SOFTWARE\Policies\Microsoft\Windows\System`).
- **Vergeten van `Ctrl + Shift + Enter` in `Win + R`**: wie alleen op `Enter` drukt na het typen van `cmd` of `wt`, start zonder beheerdersrechten. Met `Ctrl + Shift + Enter` vraag je direct een UAC-verhoging aan.

## Controle achteraf

Controleer of er geen beleidsbeperking actief is die de klembordgeschiedenis blokkeert en test de belangrijkste toetscombinaties direct op het werkstation.

```powershell safe
# Controleer of Group Policy of Intune de klembordgeschiedenis blokkeert
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System" -Name AllowClipboardHistory -ErrorAction SilentlyContinue

# Controleer recente grafische driver-resets in het systeemlogboek (optioneel)
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Display'} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Format-Table TimeCreated, Id, Message -AutoSize
```

---
id: win-ref-systeemmappen-omgevingsvariabelen
title: Overzicht van Windows-omgevingsvariabelen en systeemmappen
category: windows
subcategory: Opslag en Bestanden
description: Praktisch naslagwerk van de belangrijkste Windows-omgevingsvariabelen zoals %APPDATA%, %LOCALAPPDATA%, %PROGRAMDATA% en %SYSTEMROOT%, inclusief doel en PowerShell-gebruik.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, CMD]
tags: [omgevingsvariabelen, appdata, localappdata, programdata, systemroot, userprofile, systeemmappen, profiel, powershell, paden]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-omgevingsvariabelen-path-beheren, win-ref-cmd-naar-powershell-vertaling, win-ref-belangrijkste-logboeken-paden-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het oplossen van applicatiestoringen, het opschonen van gebruikersprofielen en het schrijven van uitrolscripts moet je precies weten waar Windows configuratiebestanden, caches en systeembestanden opslaat. Hardgecodeerde paden zoals `C:\Users\j.bakker\AppData\Local` werken slechts voor één gebruiker. Door Windows-omgevingsvariabelen te gebruiken schrijf je herbruikbare scripts en vind je direct de juiste systeemmap op elk werkstation.

## Belangrijkste omgevingsvariabelen en hun doel

Onderstaande tabel toont de meest gebruikte systeem- en gebruikersvariabelen met hun standaardpad op een Windows 10/11-installatie.

| Variabele (CMD) | PowerShell-notatie | Standaardpad | Doel en inhoud |
| --- | --- | --- | --- |
| `%APPDATA%` | `$env:APPDATA` | `C:\Users\<user>\AppData\Roaming` | Gebruikersinstellingen die mee kunnen synchroniseren (Office-sjablonen, profielen) |
| `%LOCALAPPDATA%` | `$env:LOCALAPPDATA` | `C:\Users\<user>\AppData\Local` | Apparaatspecifieke cache, logs, browserprofielen en per-user apps (Teams, VS Code) |
| `%PROGRAMDATA%` | `$env:ProgramData` | `C:\ProgramData` | Gedeelde applicatieconfiguratie en licentiedata voor alle gebruikers (verborgen map) |
| `%SYSTEMROOT%` | `$env:SystemRoot` | `C:\Windows` | Hoofdmap van het besturingssysteem (`System32`, `Logs`, `INF`, `Temp`) |
| `%USERPROFILE%` | `$env:USERPROFILE` | `C:\Users\<user>` | Hoofdmap van de aangemelde gebruiker (Bureaublad, Documenten, Downloads) |
| `%TEMP%` | `$env:TEMP` | `%LOCALAPPDATA%\Temp` | Tijdelijke werkbestanden van de huidige gebruiker en installatieprogramma's |
| `%PROGRAMFILES%` | `$env:ProgramFiles` | `C:\Program Files` | Installatiemap voor 64-bits applicaties |
| `%PROGRAMFILES(X86)%` | `${env:ProgramFiles(x86)}` | `C:\Program Files (x86)` | Installatiemap voor 32-bits applicaties op 64-bits Windows |
| `%PUBLIC%` | `$env:PUBLIC` | `C:\Users\Public` | Gedeelde mappen (zoals gedeeld bureaublad) zichtbaar voor alle lokale accounts |
| `%ALLUSERSPROFILE%` | `$env:ALLUSERSPROFILE` | `C:\ProgramData` | Verouderde alias die verwijst naar `%PROGRAMDATA%` voor compatibiliteit |

## Stappenplan en commando's

In PowerShell vraag je alle actieve omgevingsvariabelen op via de `Env:`-provider. Dit is sneller en beter filterbaar dan `set` in CMD.

```powershell safe
# Alle belangrijke mapvariabelen overzichtelijk weergeven
Get-ChildItem Env: | Where-Object Name -in @(
    'APPDATA','LOCALAPPDATA','ProgramData','SystemRoot','USERPROFILE','TEMP','ProgramFiles','ProgramFiles(x86)','PUBLIC'
) | Sort-Object Name | Format-Table Name, Value -AutoSize
```

In CMD gebruik je procenttekens rond de variabelenaam om snel naar een map te navigeren of een pad te controleren.

```cmd safe
echo Gebruikersprofiel: %USERPROFILE%
echo Roaming AppData:   %APPDATA%
echo Lokale AppData:    %LOCALAPPDATA%
echo ProgramData:       %PROGRAMDATA%
```

Wanneer je in een script robuuste systeemmappen wilt opvragen (zelfs als een variabele is aangepast), kun je in PowerShell ook de .NET-methode `[Environment]::GetFolderPath()` gebruiken.

```powershell safe
# Betrouwbare .NET-opvraging van bekende Windows-mappen
[PSCustomObject]@{
    Desktop         = [Environment]::GetFolderPath('Desktop')
    ApplicationData = [Environment]::GetFolderPath('ApplicationData')
    LocalAppData    = [Environment]::GetFolderPath('LocalApplicationData')
    CommonAppData   = [Environment]::GetFolderPath('CommonApplicationData')
}
```

## Voorbeeld

Onderstaande uitvoer toont het resultaat van het opvragen van de belangrijkste omgevingsvariabelen op een Windows 11-client.

```text output
Name              Value
----              -----
APPDATA           C:\Users\l.devries\AppData\Roaming
LOCALAPPDATA      C:\Users\l.devries\AppData\Local
ProgramData       C:\ProgramData
ProgramFiles      C:\Program Files
ProgramFiles(x86) C:\Program Files (x86)
PUBLIC            C:\Users\Public
SystemRoot        C:\Windows
TEMP              C:\Users\l.devries\AppData\Local\Temp
USERPROFILE       C:\Users\l.devries
```

Met deze waarden zie je direct of het profiel lokaal op `C:\Users` staat en waar tijdelijke bestanden terechtkomen.

## Veelvoorkomende fouten

- **Haakjes vergeten bij `${env:ProgramFiles(x86)}`**: in PowerShell breekt `$env:ProgramFiles(x86)` de syntaxis af door de ronde haakjes. Zet de variabelenaam daarom altijd tussen accolades: `${env:ProgramFiles(x86)}`.
- **Verwarring tussen `%APPDATA%` en `%LOCALAPPDATA%` bij een reset**: een applicatie resetten in `Roaming` helpt niet als de beschadigde cache (zoals van Edge of Teams) in `Local` staat. Controleer daarom altijd beide locaties.
- **Gebruikersvariabelen gebruiken in een SYSTEM-script**: wanneer een Intune- of SCCM-script onder `NT AUTHORITY\SYSTEM` draait, verwijst `$env:USERPROFILE` naar `C:\Windows\System32\config\systemprofile` in plaats van de aangemelde gebruiker.
- **Map `%PROGRAMDATA%` of `AppData` niet zien in Verkenner**: beide mappen zijn standaard verborgen. Typ het pad direct met procenttekens in de adresbalk van Verkenner (bijvoorbeeld `%LOCALAPPDATA%`) om ze zonder instellingen te wijzigen te openen.

## Controle achteraf

Verifieer dat de kernmappen bereikbaar zijn en controleer of de tijdelijke map niet overvol raakt met achtergebleven installatiebestanden.

```powershell safe
# Controleer of kernmappen bestaan en meet het aantal bestanden in de TEMP-map
@($env:APPDATA, $env:LOCALAPPDATA, $env:ProgramData, $env:TEMP) | ForEach-Object {
    [PSCustomObject]@{
        Pad      = $_
        Bestaat  = Test-Path $_
    }
}

(Get-ChildItem -Path $env:TEMP -Force -ErrorAction SilentlyContinue).Count
```

---
id: win-ref-belangrijkste-logboeken-paden-windows
title: Overzicht van kritieke Windows-logbestanden en Event Log-paden
category: windows
subcategory: Diagnostiek en Herstel
description: Compleet naslagoverzicht van de belangrijkste Windows-logbestanden (CBS.log, setupapi.dev.log, WindowsUpdate, WinRE) en Event Log-kanalen voor gerichte storingsanalyse.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Viewer]
tags: [logboeken, cbs.log, dism.log, setupapi.dev.log, windowsupdate, winre, srttrail, event log, intune, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [event-viewer-get-winevent-wevtutil, win-ref-systeemmappen-omgevingsvariabelen, win-ref-cmd-naar-powershell-vertaling]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-update mislukt, een stuurprogramma weigert te installeren of een werkstation niet meer opstart, bevat de gebruikersinterface vaak slechts een algemene foutcode. De werkelijke oorzaak staat in specifieke tekstlogs op schijf of in gespecialiseerde Event Log-kanalen. Dit naslagartikel brengt de belangrijkste logpaden samen zodat je tijdens een incident direct op de juiste plek zoekt.

## Belangrijkste logbestanden en Event Log-kanalen

Gebruik onderstaande tabel om op basis van het symptoom direct het juiste logbestand of kanaal te kiezen.

| Onderdeel / Storing | Logpad of Event Log-kanaal | Wat vind je hier terug? |
| --- | --- | --- |
| SFC & Servicing | `C:\Windows\Logs\CBS\CBS.log` | Resultaten van `sfc /scannow`, corrupte systeembestanden en update-componentfouten |
| DISM-herstel | `C:\Windows\Logs\DISM\dism.log` | Foutdetails bij `DISM /RestoreHealth` en inschakelen van Windows-onderdelen |
| Drivers & Plug-and-Play | `C:\Windows\INF\setupapi.dev.log` | Exacte foutmeldingen bij installatie van stuurprogramma's en hardware-ID's |
| Windows Update | `C:\Windows\Logs\WindowsUpdate\*.etl` | Gedetailleerde updatetraces; leesbaar te maken met `Get-WindowsUpdateLog` |
| WinRE Opstartherstel | `C:\Windows\System32\Logfiles\Srt\SrtTrail.txt` | Diagnoseverslag van automatisch opstartherstel (Startup Repair) |
| Windows Upgrade / OOBE | `C:\Windows\Panther\setuperr.log` | Kritieke fouten tijdens feature-upgrades, in-place upgrades en Sysprep |
| Intune Win32-apps & scripts | `C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\` | Uitrol- en detectielogs in `IntuneManagementExtension.log` |
| Event Log-bestanden | `C:\Windows\System32\winevt\Logs\*.evtx` | Ruwe EVTX-bestanden voor `System`, `Application`, `Security` en MDM-kanalen |
| MDM / Intune-beleid | `Microsoft-Windows-DeviceManagement-Enterprise-Diagnostics-Provider/Admin` | Fouten bij toepassen van CSP-profielen, certificaten en MDM-inschrijving |

## Stappenplan en commando's

Controleer eerst met PowerShell welke van de bekende logbestanden op de client aanwezig zijn en wanneer ze voor het laatst zijn bijgewerkt.

```powershell safe
# Status en wijzigingsdatum van kritieke Windows-logbestanden controleren
$paden = @(
    "C:\Windows\Logs\CBS\CBS.log",
    "C:\Windows\Logs\DISM\dism.log",
    "C:\Windows\INF\setupapi.dev.log",
    "C:\Windows\System32\Logfiles\Srt\SrtTrail.txt",
    "C:\Windows\Panther\setuperr.log",
    "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log"
)

$paden | ForEach-Object {
    if (Test-Path $_) {
        $item = Get-Item $_
        [PSCustomObject]@{
            Bestand   = $item.Name
            GrootteKB = [math]::Round($item.Length / 1KB, 1)
            LaatstGewijzigd = $item.LastWriteTime
        }
    }
} | Format-Table -AutoSize
```

Voor Windows Update-logs in ETL-formaat genereer je een leesbaar tekstbestand op het bureaublad. Daarnaast filter je snel de nieuwste fouten uit het MDM- en Windows Update-logboek.

```powershell safe
# ETL-traces van Windows Update samenvoegen tot een leesbaar tekstbestand
Get-WindowsUpdateLog -LogPath "$env:USERPROFILE\Desktop\WindowsUpdate.log"

# Laatste 10 foutmeldingen uit het MDM/Intune-kanaal ophalen
Get-WinEvent -LogName "Microsoft-Windows-DeviceManagement-Enterprise-Diagnostics-Provider/Admin" -MaxEvents 50 -ErrorAction SilentlyContinue |
    Where-Object LevelDisplayName -in @('Error','Warning') |
    Select-Object -First 10 TimeCreated, Id, LevelDisplayName, Message | Format-Table -Wrap
```

## Voorbeeld

Hieronder zie je de voorbeelduitvoer van de logbestandinventarisatie op een beheerd Windows 11-werkstation.

```text output
Bestand                       GrootteKB LaatstGewijzigd
-------                       --------- ---------------
CBS.log                         14820.4 15-12-2026 08:41:12
dism.log                          612.8 14-12-2026 16:10:05
setupapi.dev.log                 2340.2 15-12-2026 07:55:30
setuperr.log                        0.0 02-11-2026 11:20:44
IntuneManagementExtension.log    3190.6 15-12-2026 09:02:18
```

Een lege `setuperr.log` (`0.0 KB`) geeft aan dat de laatste Windows-upgrade zonder kritieke setupfouten is verlopen, terwijl de recente tijdstempel van `CBS.log` wijst op recente update-activiteit.

## Veelvoorkomende fouten

- **ETL-bestanden direct openen in Kladblok**: bestanden in `C:\Windows\Logs\WindowsUpdate\` zijn binaire Event Trace Logs en tonen alleen onleesbare tekens in een teksteditor. Converteer ze altijd met `Get-WindowsUpdateLog`.
- **Het verkeerde `CBS.log`-gedeelte lezen**: `CBS.log` groeit snel en bevat duizenden regels. Filter gericht op `[SR]` (System Repair) met `Select-String -Path C:\Windows\Logs\CBS\CBS.log -Pattern "\[SR\]"` om alleen SFC-uitvoer te zien.
- **WinRE-paden verwarren tijdens offline herstel**: wanneer je in de herstelomgeving (WinRE) via de opdrachtprompt kijkt, kan het Windows-volume een andere stationsletter hebben (bijvoorbeeld `D:` in plaats van `C:`). Controleer eerst met `bcdedit` of `dir D:\Windows`.
- **Geen leesrechten op beveiligde logs**: voor `CBS.log`, `Security`-events en Intune-logs is een PowerShell-sessie als administrator vereist.

## Controle achteraf

Verifieer dat je zonder toegangsproblemen foutmeldingen kunt filteren uit zowel tekstlogs als Event Viewer-kanalen.

```powershell safe
# Snelle controle op recente SFC-meldingen en kritieke systeemfouten van de laatste 24 uur
Select-String -Path "C:\Windows\Logs\CBS\CBS.log" -Pattern "Cannot repair" -ErrorAction SilentlyContinue | Select-Object -Last 5

Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=(Get-Date).AddHours(-24)} -ErrorAction SilentlyContinue |
    Select-Object -First 5 TimeCreated, ProviderName, Id, Message | Format-Table -Wrap
```

---
id: win-ref-windows-edities-home-pro-enterprise
title: Windows 11 Home, Pro, Enterprise en Education vergeleken
category: windows
subcategory: Windows 11 Beheer
description: Functionele vergelijking tussen Windows 11 Home, Pro, Enterprise en Education op het gebied van domeinbeheer, Intune, BitLocker, beveiliging en ondersteuningstermijn.
kind: reference
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Windows 11, Intune, BitLocker]
tags: [windows 11, edities, home, pro, enterprise, education, bitlocker, intune, rdp, licentie]
wp: [B1-K1-W1, P2-K2-W1]
related: [windows-11-geschiktheid-checken, win-ref-nieuwe-werkplek-opleverchecklist, windows-werkplek-schoon-opleveren-autopilot-reset-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze voor een Windows 11-editie bepaalt direct welke beheer- en beveiligingsfuncties op een werkstation beschikbaar zijn. In de praktijk worden laptops nog regelmatig geleverd met Windows 11 Home, waardoor functies zoals Active Directory-koppeling, volledig BitLocker-beheer of Remote Desktop Host ontbreken. Dit overzicht helpt je snel te bepalen welke editie vereist is en hoe je de actieve editie op een client controleert.

## Vergelijking van beheer- en beveiligingsfuncties

De tabel hieronder vergelijkt de vier meest voorkomende Windows 11-edities op functies die voor zakelijk en onderwijsbeheer doorslaggevend zijn.

| Functie / Mogelijkheid | Windows 11 Home | Windows 11 Pro | Windows 11 Enterprise | Windows 11 Education |
| --- | --- | --- | --- | --- |
| Active Directory-domeinlidmaatschap | Nee | Ja | Ja | Ja |
| Microsoft Entra ID Join & Intune MDM | Nee | Ja | Ja | Ja |
| Group Policy-beheer (`gpedit.msc` / GPO) | Nee | Ja | Ja | Ja |
| BitLocker-schijfversleuteling (volledig beheer) | Nee (alleen basis Device Encryption) | Ja | Ja | Ja |
| Remote Desktop (RDP) Host | Nee (alleen client) | Ja | Ja | Ja |
| Hyper-V en Windows Sandbox | Nee | Ja | Ja | Ja |
| Windows Autopilot-implementatie | Nee | Ja | Ja | Ja |
| AppLocker en Credential Guard (uitgebreid) | Nee | Beperkt | Ja | Ja |
| DirectAccess & Windows To Go-opvolger / Enterprise-beleid | Nee | Nee | Ja | Ja |
| Ondersteuningstermijn per feature-update | 24 maanden | 24 maanden | 36 maanden | 36 maanden |

Opmerking: Windows 11 Education biedt vrijwel dezelfde beveiligings- en beheerfuncties als Enterprise, inclusief de verlengde ondersteuningstermijn van 36 maanden, maar is specifiek gelicentieerd voor onderwijsinstellingen.

## Stappenplan en commando's

Controleer via PowerShell welke Windows-editie, versie en build op het werkstation draait en naar welke edities je direct (zonder herinstallatie) kunt upgraden.

```powershell safe
# Huidige Windows-editie, versie en build opvragen
$os = Get-CimInstance -ClassName Win32_OperatingSystem
[PSCustomObject]@{
    Editie       = $os.Caption
    Versie       = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion").DisplayVersion
    Build        = $os.BuildNumber
    Architectuur = $os.OSArchitecture
}
```

Met DISM en `slmgr` controleer je als administrator de exacte editie-ID, beschikbare upgrade-paden en de activeringsstatus.

```cmd admin
:: Huidige editie-ID en mogelijke doel-edities tonen
DISM /Online /Get-CurrentEdition
DISM /Online /Get-TargetEditions

:: Licentie- en activeringsstatus opvragen zonder pop-upvenster
cscript //nologo C:\Windows\System32\slmgr.vbs /dli
```

## Voorbeeld

Hieronder zie je de voorbeelduitvoer van de PowerShell-controle en `slmgr.vbs /dli` op een zakelijke Windows 11-laptop.

```text output
Editie                  Versie Build Architectuur
------                  ------ ----- ------------
Microsoft Windows 11 Pro 24H2   26100 64-bit

Name: Windows(R), Professional edition
Description: Windows(R) Operating System, OEM_DM channel
Partial Product Key: XXXXX
License Status: Licensed
```

Uit deze uitvoer blijkt dat het apparaat draait op Windows 11 Pro met een OEM-licentie. Door een geldige Microsoft 365 E3/E5-gebruikerslicentie toe te wijzen in Entra ID wordt het systeem automatisch via Subscription Activation naar Enterprise opgewaardeerd.

## Veelvoorkomende fouten

- **Aannemen dat Windows 11 Home in Intune kan worden ingeschreven**: Windows 11 Home ondersteunt geen Entra ID Join en geen volledige Autopilot-uitrol. Upgrade eerst naar minimaal Windows 11 Pro voordat je het toestel registreert.
- **Device Encryption verwarren met volledig BitLocker-beheer**: Home ondersteunt basis-apparaatversleuteling gekoppeld aan een Microsoft-account, maar biedt geen centraal herstelsleutelbeheer via AD/Intune of geavanceerde encryptiebeleidsregels.
- **Enterprise-upgrade verwachten zonder Pro-basislicentie**: voor Microsoft 365 Subscription Activation naar Windows 11 Enterprise is een geactiveerde Windows 11 Pro-basislicentie op het apparaat vereist.
- **Vergeten van de 36 maanden levenscyclus**: organisaties met trage uitrolcycli kiezen soms voor Pro, terwijl Enterprise of Education 12 maanden extra beveiligingsupdates per jaarlijkse release biedt.

## Controle achteraf

Controleer na een editie-upgrade (bijvoorbeeld van Pro naar Enterprise) of de nieuwe editie actief is en de licentiestatus op `Licensed` staat.

```powershell safe
# Controleer de actieve editie via Get-WindowsEdition (vereist admin) of WMI
(Get-CimInstance Win32_OperatingSystem).Caption

# Controleer of de licentie geactiveerd is (LicenseStatus 1 = Licensed)
Get-CimInstance SoftwareLicensingProduct -Filter "ApplicationID='55c92734-d682-4d71-983e-d6ec3f16059f' AND PartialProductKey IS NOT NULL" |
    Select-Object Name, Description, LicenseStatus
```

---
id: win-ref-nieuwe-werkplek-opleverchecklist
title: Praktische oplever- en controlechecklist voor een Windows 11-werkstation
category: windows
subcategory: Apparaatbeheer en Intune
description: Gestructureerde opleverchecklist met PowerShell-controles om een nieuw of heringericht Windows 11-werkstation volledig te verifiëren vóór uitgifte aan de eindgebruiker.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows 11, PowerShell, BitLocker, Intune]
tags: [opleverchecklist, werkplekbeheer, windows 11, autopilot, bitlocker, defender, tpm, secure boot, controle, uitgifte]
wp: [B1-K1-W1, P2-K2-W1]
related: [windows-werkplek-schoon-opleveren-autopilot-reset-client, win-ref-windows-edities-home-pro-enterprise, win-ref-sneltoetsen-beheerders-windows11]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een werkstation dat zonder eindcontrole wordt uitgegeven leidt vaak binnen enkele uren tot supportmeldingen: een ontbrekende BitLocker-versleuteling, niet-geïnstalleerde dockingdrivers, een verouderde Windows-build of onbedoelde lokale beheerdersrechten. Met deze opleverchecklist en het bijbehorende PowerShell-controlescript verifieer je in enkele minuten alle technische en beveiligingseisen vóór overdracht aan de gebruiker.

## Opleverpunten en acceptatiecriteria

Loop onderstaande controlepunten af bij elke nieuwe inrichting of heruitgifte van een Windows 11-client.

| Categorie | Controlepunt | Acceptatiecriterium |
| --- | --- | --- |
| Identiteit & Beheer | Entra ID Join / AD-domein & MDM-inschrijving | `AzureAdJoined : YES` (of `DomainJoined : YES`) en actief in Intune |
| Hardwarebeveiliging | TPM 2.0 en Secure Boot | `TpmReady : True` en `Confirm-SecureBootUEFI : True` |
| Schijfversleuteling | BitLocker op systeemvolume (`C:`) | `ProtectionStatus : On` en herstelsleutel opgeslagen in Entra ID/AD |
| Endpoint-beveiliging | Microsoft Defender Antivirus | Realtime-beveiliging actief en definities jonger dan 48 uur |
| Updates & Drivers | Windows Update en Apparaatbeheer | Geen openstaande kritieke updates en 0 apparaten met status `Error` |
| Accounts & Rechten | Lokale `Administrators`-groep | Alleen geautoriseerde beheeraccounts; geen standaardgebruiker als admin |
| Netwerk & Tijd | Tijdzone, NTP-sync en DNS | Juiste tijdzone (`W. Europe Standard Time`) en werkende interne/externe DNS |
| Randapparatuur | Audio, camera, Wi-Fi en docking | Beeld, netwerk en opladen getest op het beoogde dockingstation |

## Stappenplan en commando's

Voer onderstaand PowerShell-script uit in een verhoogde sessie (Administrator) om de technische opleverpunten automatisch in één rapport samen te vatten.

```powershell safe
# Geautomatiseerde oplevercontrole voor een Windows 11-werkstation (uitvoeren als Admin)
$os       = Get-CimInstance Win32_OperatingSystem
$bl       = Get-BitLockerVolume -MountPoint "C:" -ErrorAction SilentlyContinue
$tpm      = Get-Tpm -ErrorAction SilentlyContinue
$mp       = Get-MpComputerStatus -ErrorAction SilentlyContinue
$foutDevs = @(Get-PnpDevice -Status Error -ErrorAction SilentlyContinue)
$schijfC  = Get-PSDrive -Name C

[PSCustomObject]@{
    Computernaam        = $env:COMPUTERNAME
    WindowsEditie       = $os.Caption
    Build               = $os.BuildNumber
    VrijeRuimteC_GB     = [math]::Round($schijfC.Free / 1GB, 1)
    SecureBoot          = (Confirm-SecureBootUEFI -ErrorAction SilentlyContinue)
    TpmGereed           = $tpm.TpmReady
    BitLockerStatus     = $bl.ProtectionStatus
    DefenderRealtime    = $mp.RealTimeProtectionEnabled
    DefenderSigLeeftijd = $mp.AntivirusSignatureAge
    DriverFouten        = $foutDevs.Count
    Tijdzone            = (Get-TimeZone).Id
} | Format-List
```

Controleer aansluitend de Entra ID-/domeinstatus en de leden van de lokale beheerdersgroep.

```powershell safe
# Entra ID- en MDM-status bekijken
dsregcmd /status | Select-String "AzureAdJoined|DomainJoined|TenantName|MdmUrl"

# Leden van de lokale Administrators-groep controleren
Get-LocalGroupMember -Group "Administrators" | Select-Object Name, ObjectClass, PrincipalSource
```

## Voorbeeld

Een correct ingericht Windows 11-werkstation levert onderstaande overzichtelijke controle-uitvoer op.

```text output
Computernaam        : WKS-NL-0428
WindowsEditie       : Microsoft Windows 11 Enterprise
Build               : 26100
VrijeRuimteC_GB     : 384.6
SecureBoot          : True
TpmGereed           : True
BitLockerStatus     : On
DefenderRealtime    : True
DefenderSigLeeftijd : 0
DriverFouten        : 0
Tijdzone            : W. Europe Standard Time
```

Alle kernwaarden staan op groen: Secure Boot en TPM zijn actief, BitLocker beveiligt de C-schijf, Defender-definities zijn vandaag bijgewerkt en er zijn geen stuurprogrammafouten.

## Veelvoorkomende fouten

- **BitLocker staat op `Off` terwijl versleuteling wel gestart is**: wanneer BitLocker nog in de status `EncryptionInProgress` staat of wacht op activatie (`ProtectionStatus : Off`), is de herstelsleutel mogelijk nog niet geback-upt. Wacht tot `VolumeStatus` op `FullyEncrypted` staat en controleer de sleutel in Intune.
- **Tijdelijk installatieaccount vergeten te verwijderen**: beheerders maken soms een lokaal testaccount aan tijdens de voorbereiding. Verwijder ongebruikte testprofielen en controleer `Get-LocalGroupMember -Group "Administrators"` vóór uitgifte.
- **Alleen controleren op bekabeld netwerk**: test na het afkoppelen van de netwerkkabel of het bedrijfs-Wi-Fi-profiel (802.1X/certificaat) en de VPN-client probleemloos verbinden.
- **Verouderde BIOS/UEFI-firmware overslaan**: een volledig bijgewerkte Windows-installatie kan alsnog stabiliteitsproblemen op USB-C-docks geven als de fabrikant-firmware (via Dell Command Update, Lenovo Vantage of HP Image Assistant) niet is bijgewerkt.

## Controle achteraf

Leg de definitieve uitkomst vast in het opleverticket of CMDB en voer een laatste controle uit op de NTP-tijdsynchronisatie en recente herstartstatus.

```powershell safe
# Controleer tijdsynchronisatie en laatste herstarttijd
w32tm /query /status | Select-String "Source|Last Successful Sync Time"
(Get-CimInstance Win32_OperatingSystem).LastBootUpTime
```
