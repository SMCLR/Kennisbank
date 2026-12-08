---
id: windows-client-winget-upgrade-all-updates-beheren
title: Applicatie-updates beheren met winget upgrade
category: windows
subcategory: Softwarebeheer
description: Controleer, filter en installeer beschikbare software-updates op Windows-werkstations via Windows Package Manager (winget).
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, CMD, winget]
tags: [winget, winget upgrade, software-updates, applicatiebeheer, pakketbeheer, winget pin, silent install, windows package manager, patchbeheer, werkstationbeheer]
wp: [B1-K1-W3, B1-K3-W2]
related: [winget-softwarebeheer, windows-client-edge-enterprise-profielen-synchronisatie, trage-pc-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `winget upgrade` houd je derde-partijapplicaties op Windows 10 en Windows 11 centraal en herhaalbaar up-to-date zonder handmatig losse installers te downloaden. Op beheerde werkstations kun je eerst inventariseren welke pakketten verouderd zijn, kritieke pakketten vastzetten met `winget pin` en overige applicaties stil bijwerken.

| Optie of subcommando | Functie | Gebruik op werkstation |
|---|---|---|
| `winget upgrade` | Toont geinstalleerde pakketten waarvoor een nieuwere versie beschikbaar is | Veilige controle vooraf |
| `--id <PakketId> -e` | Werkt precies een specifiek pakket bij op exacte ID | Gericht patchen zonder nevenschade |
| `--all` | Werkt alle gevonden beschikbare updates achter elkaar bij | Periodiek onderhoud |
| `--silent` | Voert installers stil uit zonder klikvensters | Voorkomt gebruikersinteractie |
| `--accept-package-agreements` | Accepteert pakketlicenties automatisch | Nodig bij onbeheerde updates |
| `--accept-source-agreements` | Accepteert bronvoorwaarden automatisch | Voorkomt blokkade bij eerste run |
| `winget pin add --id <Id>` | Sluit een pakket uit van `winget upgrade --all` | Beschermt versiegevoelige software |

Start altijd met het verversen van de lokale broncatalogus en het opvragen van de openstaande updates en actieve pins.

```powershell safe
winget source update
winget upgrade
winget pin list
```

Wil je een specifieke applicatie uitsluiten van bulk-updates, zet dat pakket dan eerst vast. Daarna kun je een enkel pakket of alle overige pakketten stil bijwerken vanuit een verhoogde terminal.

```powershell change admin
# Pakket vastzetten zodat --all deze versie overslaat
winget pin add --id "Oracle.JavaRuntimeEnvironment" --exact --blocking

# Gericht een enkel pakket stil bijwerken
winget upgrade --id "Mozilla.Firefox" --exact --silent --accept-package-agreements --accept-source-agreements

# Alle niet-gepinde pakketten met bekende versie stil bijwerken
winget upgrade --all --silent --accept-package-agreements --accept-source-agreements
```

## Voorbeeld

Onderstaande uitvoer toont een typische inventarisatie op een kantoorwerkstation voordat updates worden doorgevoerd.

```text output
Naam                Id                        Versie    Beschikbaar Bron
--------------------------------------------------------------------------
7-Zip 23.01 (x64)   7zip.7zip                 23.01     24.08       winget
Mozilla Firefox     Mozilla.Firefox           128.0.3   131.0.2     winget
Notepad++ (64-bit)  Notepad++.Notepad++       8.6.8     8.7         winget
3 upgrades beschikbaar.
```

## Veelvoorkomende fouten

- **Huidige versie staat op `Unknown`**: Sommige installers registreren geen versienummer in het Windows-register. Deze pakketten worden overgeslagen tenzij je bewust `--include-unknown` toevoegt, maar test dat eerst per pakket om ongewenste herinstallaties te voorkomen.
- **Applicatie staat nog open tijdens het bijwerken**: Browsers en achtergrondtools kunnen de installatie blokkeren of een herstart forceren. Sluit de betreffende applicatie eerst af of plan het onderhoud buiten kantoortijd.
- **Fout op verouderde bron of ontbrekende `winget`**: Op oudere Windows 10-images ontbreekt App Installer of is de catalogus verouderd. Voer `winget source reset --force` uit of werk App Installer bij via de Microsoft Store.
- **Rechtenconflict tussen gebruikers- en machine-installatie**: Wanneer een applicatie systeembreed is geinstalleerd maar zonder administratorrechten wordt bijgewerkt, mislukt de upgrade of ontstaat er een dubbele gebruikersinstallatie. Draai beheerupdates daarom in een verhoogde sessie.

## Controle achteraf

Controleer na het bijwerken of de lijst met openstaande updates leeg is (of alleen bewust gepinde pakketten bevat) en verifieer de nieuwe versienummers.

```powershell safe
winget upgrade
winget list --id "Mozilla.Firefox" --exact
winget pin list
```

---
id: windows-client-netwerkshare-smb-verificatie-cmdkey
title: SMB-aanmeldgegevens voor netwerkshares beheren met cmdkey
category: windows
subcategory: Netwerkshares
description: Sla SMB-aanmeldgegevens op, bekijk ze en verwijder verouderde referenties uit Windows Referentiebeheer met cmdkey en net use.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, CMD, PowerShell, SMB]
tags: [cmdkey, netwerkshare, smb, referentiebeheer, credential manager, net use, toegangsweigering, fout 1219, netwerkschijf, wachtwoordbeheer]
wp: [B1-K1-W1, B1-K1-W3, B1-K3-W2]
related: [netwerkshares-net-use-smbshare, windows-client-eventlog-stroom-herstart-41-6008-1074, windows-client-edge-enterprise-profielen-synchronisatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client verbindt met een SMB-netwerkshare op een NAS, een losse bestandsserver of een ander domein, slaat Windows de aanmeldgegevens op in Referentiebeheer (Windows Credential Manager). Met `cmdkey` inspecteer, beheer en verwijder je die opgeslagen referenties direct vanaf de opdrachtregel om wachtwoordprompts, verlopen referenties en accountconflicten op te lossen.

| Commando of optie | Werking | Typisch gebruik |
|---|---|---|
| `cmdkey /list` | Toont alle opgeslagen referenties voor de huidige gebruiker | Controleren op oude of dubbele servers |
| `cmdkey /add:<server>` | Slaat een nieuwe Windows-referentie op voor een host of IP | Netwerkshare automatisch verbinden |
| `/user:<domein\gebruiker>` | Bepaalt het account waarmee wordt aangemeld | Expliciet scheiden van lokaal account |
| `/pass:*` | Vraagt interactief om het wachtwoord zonder schermweergave | Veiliger dan wachtwoord in tekst typen |
| `cmdkey /delete:<target>` | Verwijdert een opgeslagen referentie uit Referentiebeheer | Oude wachtwoorden en fout 1219 oplossen |
| `net use` | Toont of beheert actieve SMB-sessies en netwerkstations | Controleren of een `IPC$`-sessie openstaat |

Begin met het uitlezen van zowel de opgeslagen referenties als de actieve SMB-verbindingen voor de huidige gebruikerssessie.

```cmd safe
cmdkey /list
net use
```

Verwijder eerst eventuele verouderde referenties of openstaande `IPC$`-sessies voordat je een nieuwe referentie vastlegt en de netwerkschijf koppelt. Gebruik altijd `/pass:*` zodat het wachtwoord niet in de commandohistorie belandt.

```cmd change
:: Oude sessie en referentie opschonen
net use \\filesrv01.kantoor.local\IPC$ /delete
cmdkey /delete:filesrv01.kantoor.local

:: Nieuwe referentie interactief opslaan en share koppelen
cmdkey /add:filesrv01.kantoor.local /user:KANTOOR\j.janssen /pass:*
net use Z: \\filesrv01.kantoor.local\Projecten /persistent:yes
```

## Voorbeeld

Na het toevoegen van de referentie toont `cmdkey /list` de doelserver, het type referentie en het gekoppelde gebruikersaccount.

```text output
Huidige opgeslagen referenties:

    Doel: Domain:target=filesrv01.kantoor.local
    Type: Domeinwachtwoord
    Gebruiker: KANTOOR\j.janssen
    Alleen voor lokale computer persistent
```

## Veelvoorkomende fouten

- **Systeemfout 1219 (meerdere verbindingen naar dezelfde server)**: Windows staat niet toe dat een gebruiker met twee verschillende accounts tegelijk op dezelfde server verbindt. Verbreek eerst bestaande sessies met `net use \\server\IPC$ /delete` of `net use * /delete` en verbind opnieuw met een enkel account.
- **Verschil tussen hostnaam, FQDN en IP-adres**: Een referentie opgeslagen voor `filesrv01` wordt niet automatisch gebruikt wanneer de share via `filesrv01.kantoor.local` of `192.168.10.20` wordt benaderd. Zorg dat het doel in `cmdkey` exact overeenkomt met het UNC-pad.
- **Wachtwoord in platte tekst in een script zetten**: Gebruik in productie of documentatie geen `/pass:Geheim123`. Gebruik `/pass:*` voor interactieve invoer of een gecontroleerde domeinauthenticatie via Kerberos.
- **Opgeslagen oud wachtwoord veroorzaakt accountvergrendeling**: Na een domeinwachtwoordwijziging blijft een oud opgeslagen item in Referentiebeheer foutieve aanmeldpogingen sturen. Verwijder verouderde entries direct met `cmdkey /delete`.

## Controle achteraf

Verifieer dat precies de juiste referentie aanwezig is, de netwerkschijf de status `OK` heeft en de map leesbaar is zonder extra wachtwoordprompt.

```cmd safe
cmdkey /list
net use
dir Z:\
```

---
id: windows-client-eventlog-stroom-herstart-41-6008-1074
title: Onverwachte herstarts en stroomuitval analyseren met Event ID 41, 6008 en 1074
category: windows
subcategory: Logboeken en diagnose
description: Onderscheid geplande herstarts van plotselinge stroomuitval of crashes in het Windows Systeemlogboek met PowerShell Get-WinEvent.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Event Viewer]
tags: [eventlog, event id 41, event id 6008, event id 1074, kernel-power, onverwachte herstart, stroomuitval, bsod, get-winevent, systeemlogboek, storingsdiagnose]
wp: [B1-K3-W2, B1-K1-W3]
related: [event-viewer-get-winevent-wevtutil, trage-pc-diagnosepad, windows-client-schijfprestaties-trim-ssd-defrag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een werkstation spontaan uitvalt of herstart, biedt het Windows Systeemlogboek (`System`) een betrouwbare tijdlijn om de oorzaak te achterhalen. Door Event ID `1074`, `6008`, `41` en `1001` in samenhang uit te lezen met `Get-WinEvent`, maak je snel onderscheid tussen een geplande update-herstart, een BSOD (stuurprogramma- of geheugenfout), een ingedrukte aan-uitknop of daadwerkelijke stroomuitval.

| Event ID | Bron (Provider) | Betekenis | Diagnose-aanwijzing |
|---|---|---|---|
| `1074` | `User32` | Proces of gebruiker startte een nette herstart of afsluiting | Toont proces (zoals `MoUsoCoreWorker.exe` of `explorer.exe`) en reden |
| `6006` | `EventLog` | Logboekservice werd netjes gestopt bij afsluiten | Ontbreekt meestal na een harde crash of stroomonderbreking |
| `6008` | `EventLog` | De vorige afsluiting van het systeem was onverwacht | Wordt gelogd bij de eerstvolgende opstart met het geschatte uitvaltijdstip |
| `41` | `Microsoft-Windows-Kernel-Power` | Systeem is opnieuw gestart zonder eerst netjes af te sluiten | Inspecteer `BugcheckCode` en `PowerButtonTimestamp` in XML-details |
| `1001` | `Microsoft-Windows-WER-SystemErrorReporting` | Systeem is opnieuw gestart na een bugcheck (BSOD) | Bevat de stopcode en het pad naar het minidump-bestand |

Vraag eerst de relevante gebeurtenissen van de afgelopen 14 dagen chronologisch op.

```powershell safe
$start = (Get-Date).AddDays(-14)
Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Id        = 41, 6006, 6008, 1074, 1001
    StartTime = $start
} | Select-Object TimeCreated, Id, ProviderName, @{
    Name       = 'Samenvatting'
    Expression = { ($_.Message -split "`r?`n")[0] }
} | Format-Table -AutoSize
```

Om bij Event ID `41` exact te bepalen of het om een BSOD, de aan-uitknop of stroomuitval ging, lees je de gestructureerde XML-velden uit.

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41 } -MaxEvents 5 | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    foreach ($node in $xml.Event.EventData.Data) {
        $data[$node.Name] = $node.'#text'
    }
    [PSCustomObject]@{
        TimeCreated          = $_.TimeCreated
        BugcheckCode         = $data['BugcheckCode']
        PowerButtonTimestamp = $data['PowerButtonTimestamp']
        SleepInProgress      = $data['SleepInProgress']
    }
} | Format-Table -AutoSize
```

## Voorbeeld

In de uitvoer hieronder zie je een normale update-herstart (`1074` gevolgd door `6006`) en een dag later een onverwachte uitval (`6008` en `41`) waarbij zowel `BugcheckCode` als `PowerButtonTimestamp` op `0` staan, wat wijst op plotseling spanningsverlies of een hardwarematige reset.

```text output
TimeCreated          Id ProviderName                    Samenvatting
-----------          -- ------------                    ------------
05-12-2026 08:14:22  41 Microsoft-Windows-Kernel-Power  Het systeem is opnieuw opgestart zonder eerst goed af te sluiten.
05-12-2026 08:14:28 6008 EventLog                       De vorige afsluiting van het systeem om 16:42:11 op 04-12-2026 was onverwacht.
03-12-2026 22:01:15 6006 EventLog                       De Event Log-service is gestopt.
03-12-2026 22:01:02 1074 User32                         Het proces C:\Windows\system32\svchost.exe heeft opnieuw opstarten gestart.

TimeCreated         BugcheckCode PowerButtonTimestamp SleepInProgress
-----------         ------------ -------------------- ---------------
05-12-2026 08:14:22 0            0                    0
```

## Veelvoorkomende fouten

- **Event ID `41` direct op een kapotte voeding schuiven**: Alleen wanneer `BugcheckCode` gelijk is aan `0` en `PowerButtonTimestamp` gelijk is aan `0`, wijst Event `41` sterk op stroomuitval, accu-uitval, oververhitting of moederbordreset. Een `BugcheckCode` ongelijk aan `0` wijst juist op een BSOD door een driver of geheugenfout.
- **Tijdstip van Event `6008` verkeerd lezen**: Het `TimeCreated`-veld van Event `6008` is het moment waarop de pc weer aanging, niet het moment waarop de storing optrad. Lees het werkelijke uitvaltijdstip altijd uit de berichttekst.
- **Geen crashdump kunnen vinden na een BSOD**: Als het wisselbestand (pagefile) is uitgeschakeld of de systeemschijf vol zit, kan Windows geen minidump schrijven ondanks een bugcheck.
- **Snel opstarten (Fast Startup) verwarren met herstarten**: Bij gewoon afsluiten met Fast Startup actief wordt de kernel opgeslagen in `hiberfil.sys`; gebruik bij storingen altijd expliciet Opnieuw opstarten voor een schone kernelstart.

## Controle achteraf

Controleer na het verhelpen van de oorzaak (zoals een driver-update, nieuwe voedingsadapter of BIOS-update) of er nog minidumps zijn aangemaakt en of recente herstarts schoon worden vastgelegd met `1074` en `6006`.

```powershell safe
Get-ChildItem -Path "C:\Windows\Minidump" -ErrorAction SilentlyContinue | Select-Object Name, LastWriteTime, Length
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41, 6008, 1074 } -MaxEvents 5 | Select-Object TimeCreated, Id, ProviderName
```

---
id: windows-client-schijfprestaties-trim-ssd-defrag
title: SSD-optimalisatie, TRIM en schijfprestaties beheren op Windows
category: windows
subcategory: Schijfbeheer
description: Controleer de TRIM-status, media-detectie en geplande schijfoptimalisatie van SSD en HDD met fsutil, Optimize-Volume en defrag.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, CMD]
tags: [ssd, trim, defrag, optimize-volume, fsutil, schijfprestaties, retrim, schijfoptimalisatie, nvme, trage schijf, storage]
wp: [B1-K1-W3, B1-K3-W2]
related: [windows-diskpart-schijfbeheer, trage-pc-diagnosepad, windows-client-eventlog-stroom-herstart-41-6008-1074]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Solid State Drive (SSD) werkt anders dan een magnetische harde schijf (HDD). Klassiek defragmenteren versnelt een SSD nauwelijks en veroorzaakt onnodige schrijfslijtage, terwijl `TRIM` (`ReTrim`) juist essentieel is om verwijderde blokken op tijd vrij te geven voor snelle schrijfacties. Met PowerShell en `fsutil` controleer je of Windows de schijf correct als SSD herkent, of TRIM actief is en of de geplande optimalisatie goed loopt.

| Commando | Doel | Verwachte waarde bij gezonde SSD |
|---|---|---|
| `Get-PhysicalDisk` | Controleert herkend schijftype (`MediaType`) en gezondheid | `MediaType = SSD`, `HealthStatus = Healthy` |
| `fsutil behavior query DisableDeleteNotify` | Controleert of Windows TRIM-opdrachten verstuurt | `0` (ingeschakeld voor NTFS/ReFS) |
| `Optimize-Volume -DriveLetter C -ReTrim -Verbose` | Voert direct een TRIM-optimalisatie uit op het volume | Meldt succesvolle slab-/TRIM-verwerking |
| `defrag C: /A /V` | Analyseert het volume zonder direct te wijzigen | Geeft status van ruimte-efficientie en type |
| `Get-ScheduledTask -TaskName ScheduledDefrag` | Controleert automatische Windows-schijfoptimalisatie | `State = Ready` met recente succesvolle run |

Controleer eerst zonder wijzigingen de fysieke schijfdetectie, de TRIM-instelling en de status van de geplande Windows-taak.

```powershell safe
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, BusType, HealthStatus, OperationalStatus | Format-Table -AutoSize
fsutil behavior query DisableDeleteNotify
Get-ScheduledTask -TaskPath "\Microsoft\Windows\Defrag\" | Select-Object TaskName, State
```

Staat TRIM uitgeschakeld (`1`) of wil je direct na grote opschoningen een handmatige ReTrim draaien, voer dan onderstaande opdrachten uit als administrator.

```powershell change admin
# TRIM inschakelen op NTFS (0 betekent actief)
fsutil behavior set DisableDeleteNotify 0

# Handmatige ReTrim uitvoeren op schijf C
Optimize-Volume -DriveLetter C -ReTrim -Verbose
```

## Voorbeeld

Een correct geconfigureerde NVMe-SSD toont `MediaType` als `SSD`, heeft `DisableDeleteNotify = 0` en voltooit `-ReTrim` binnen enkele seconden.

```text output
FriendlyName            MediaType BusType HealthStatus OperationalStatus
------------            --------- ------- ------------ -----------------
SAMSUNG MZVL2512HCJQ    SSD       NVMe    Healthy      OK

NTFS DisableDeleteNotify = 0  (Uitgeschakeld)
ReFS DisableDeleteNotify = 0  (Uitgeschakeld)

VERBOSE: Invoking retrim on OS (C:)...
VERBOSE: Retrim:  100% complete.
```

## Veelvoorkomende fouten

- **De waarde `0` bij `DisableDeleteNotify` verkeerd uitleggen**: Door de dubbele ontkenning in de naam betekent `0` dat het uitschakelen van meldingen uit staat, dus TRIM is juist actief. Alleen bij waarde `1` is TRIM uitgeschakeld.
- **SSD wordt als `HDD` of `Unspecified` herkend**: Verouderde opslag- of RAID-stuurprogramma's verbergen soms het media-type voor Windows. Werk de chipset- en storage-driver bij en voer `winsat formal` uit als Windows het schijftype opnieuw moet bepalen.
- **`-Defrag` gebruiken op een SSD in plaats van `-ReTrim`**: Forceer geen volledige bestandsdefragmentatie op een SSD. Gebruik voor SSD's `-ReTrim` of laat Windows met `Optimize-Volume -DriveLetter C` zelf de juiste methode per schijftype kiezen.
- **Trage schrijfsnelheid door gebrek aan vrije ruimte**: Zelfs met actieve TRIM zakt een SSD sterk in prestaties wanneer minder dan 10 tot 15 procent van de capaciteit vrij is. Ruim eerst tijdelijke bestanden en oude gebruikersprofielen op.

## Controle achteraf

Controleer na het uitvoeren van de optimalisatie de vrije schijfruimte, de bevestigde TRIM-status en het resultaat van de automatische onderhoudstaak.

```powershell safe
Get-Volume -DriveLetter C | Select-Object DriveLetter, FileSystemLabel, SizeRemaining, Size
fsutil behavior query DisableDeleteNotify
Get-ScheduledTaskInfo -TaskPath "\Microsoft\Windows\Defrag\" -TaskName "ScheduledDefrag" | Select-Object LastRunTime, LastTaskResult
```

---
id: windows-client-edge-enterprise-profielen-synchronisatie
title: Microsoft Edge werkprofielen en synchronisatie beheren en herstellen
category: windows
subcategory: Softwarebeheer
description: Beheer zakelijke Edge-profielen, controleer beleidsinstellingen en los synchronisatieproblemen met Microsoft Entra ID op.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Edge, GPO]
tags: [microsoft edge, edge profielen, synchronisatie, enterprise sync, edge policy, entra id, favorieten synchroniseren, browserbeheer, gebruikersprofiel, gpo]
wp: [B1-K1-W1, B1-K1-W3, B1-K3-W2]
related: [windows-client-winget-upgrade-all-updates-beheren, windows-client-netwerkshare-smb-verificatie-cmdkey, trage-pc-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Client Documentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zakelijke Windows 10/11-omgevingen koppelen medewerkers Microsoft Edge aan hun Microsoft Entra ID-werkaccount zodat favorieten, opgeslagen instellingen en zakelijke extensies automatisch over werkstations synchroniseren. Door profielscheiding, actieve beleidsregels en de Entra-tokenstatus gestructureerd te controleren, los je synchronisatiefouten op zonder gebruikersdata kwijt te raken.

| Locatie of diagnosepagina | Doel | Wat je controleert |
|---|---|---|
| `edge://policy` | Toont alle toegepaste GPO- en Intune-beleidsregels | Of `SyncDisabled`, `ForceSync` of `BrowserSignin` actief zijn |
| `edge://sync-internals` | Live technische status van Edge-synchronisatie | `Transport State`, laatste foutmelding en gesynchroniseerde datatypes |
| `edge://profile-internals` | Overzicht van lokale Edge-profielen en profielmappen | Welk mapnaam (`Default`, `Profile 1`) bij het werkaccount hoort |
| `HKLM:\SOFTWARE\Policies\Microsoft\Edge` | Machinebeleid in het Windows-register | Bron van afgedwongen bedrijfsinstellingen |
| `%LOCALAPPDATA%\Microsoft\Edge\User Data` | Lokale opslag van profielen, bookmarks en cache | Backup maken voorafgaand aan een profielreset |

Controleer eerst zonder wijzigingen welke Edge-beleidsregels actief zijn, welke profielmappen lokaal bestaan en of het werkstation een geldige Entra ID-koppeling (`AzureAdPrt`) heeft.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Edge" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKCU:\SOFTWARE\Policies\Microsoft\Edge" -ErrorAction SilentlyContinue
Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Edge\User Data" -Directory | Where-Object { $_.Name -match '^(Default|Profile \d+)$' } | Select-Object Name, LastWriteTime
dsregcmd /status | Select-String -Pattern "AzureAdJoined|DomainJoined|AzureAdPrt"
```

Blijft een specifiek Edge-profiel corrupt of weigert de synchronisatie na beleidscontrole te herstellen, sluit Edge dan volledig af en hernoem de lokale profielmap als backup. Na herstart bouwt Edge het werkprofiel schoon opnieuw op en haalt gesynchroniseerde gegevens terug uit de cloud.

```powershell change
# Alle Edge-processen netjes stoppen zodat bestanden niet vergrendeld zijn
Get-Process -Name "msedge" -ErrorAction SilentlyContinue | Stop-Process -Force

# Bestaande profielmap veiligstellen door te hernoemen in plaats van te verwijderen
$edgeRoot = Join-Path $env:LOCALAPPDATA "Microsoft\Edge\User Data"
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
Rename-Item -Path (Join-Path $edgeRoot "Default") -NewName "Default.bak-$stamp"
```

## Voorbeeld

Een goed functionerende zakelijke werkplek toont actief aanmeld- en sync-beleid in het register, een geldige `AzureAdPrt`-status en een herkenbare lokale profielmap.

```text output
BrowserSignin   : 2
ForceSync       : 1
SyncDisabled    : 0
PSPath          : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Edge

Name      LastWriteTime
----      -------------
Default   06-12-2026 09:18:44
Profile 1 02-12-2026 14:05:12

    AzureAdJoined : YES
    DomainJoined  : YES
    AzureAdPrt    : YES
```

## Veelvoorkomende fouten

- **Aangemeld met persoonlijk account in plaats van werkaccount**: Een gebruiker maakt per ongeluk een priveprofiel aan waardoor zakelijke favorieten en extensies niet meegaan naar andere pc's. Controleer in `edge://profile-internals` dat het werkdomein actief is.
- **Beleid `SyncDisabled = 1` blokkeert synchronisatie stilzwijgend**: Een oud GPO- of Intune-profiel kan sync uitschakelen. Controleer `edge://policy` op conflicterende regels voordat je profielen reset.
- **Ontbrekende Primary Refresh Token (`AzureAdPrt : NO`)**: Zonder geldig Entra-token blijft Edge om aanmelding vragen of pauzeert de synchronisatie. Laat de gebruiker opnieuw verifiëren onder Windows-instellingen bij Werk of school.
- **Profielmap direct verwijderen zonder export of backup**: Lokale favorieten die nooit gesynchroniseerd waren gaan verloren bij direct wissen. Hernoem de map altijd eerst naar `.bak` of exporteer `Bookmarks` voordat je opschoont.

## Controle achteraf

Start Microsoft Edge opnieuw op, meld aan met het werkaccount en controleer dat de nieuwe profielmap is aangemaakt, `edge://sync-internals` de status `Active` toont en favorieten terug zijn.

```powershell safe
Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Edge\User Data" -Directory | Where-Object { $_.Name -match '^(Default|Profile)' } | Select-Object Name, LastWriteTime
Test-Path -Path "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Bookmarks"
```
