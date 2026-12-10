---
id: windows-gebruikersprofiel-grootte-opruimen-appdata
title: Gebruikersprofiel en AppData analyseren en opruimen
category: windows
subcategory: Gebruikersprofielen
description: Stappenplan om grote Windows-gebruikersprofielen en AppData-mappen veilig te analyseren, op te ruimen en schijfruimte terug te winnen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, PowerShell, AppData, NTFS]
tags: [gebruikersprofiel, user profile, appdata, schijfruimte, disk space, temp, opruimen, cleanup, local, roaming, profielgrootte, cache]
wp: [B1-K1-W2, B1-K2-W2, B1-K3-W1]
related: [windows-verkenner-snelkoppelingen-herstarten-explorer, ntfs-rechten-icacls, windows-diskpart-schijfbeheer, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn - User Profiles overview | https://learn.microsoft.com/en-us/windows/client-management/client-tools/user-profiles | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een Windows-werkstation of RDS-host bijna geen vrije ruimte meer heeft op de `C:`-schijf, aanmelden traag verloopt door een te groot gebruikersprofiel, of wanneer je oude profielen veilig wilt opschonen zonder gebruikersdata te verliezen.

## Opbouw van AppData en profielmappen

In `C:\Users\gebruikersnaam` bewaart Windows niet alleen documenten en bureaubladbestanden, maar ook verborgen applicatiedata in `AppData`. Vooral cachemappen van browsers, Microsoft Teams, Outlook en tijdelijke bestanden groeien snel tot tientallen gigabytes.

| Map binnen profiel | Doel en gedrag | Veelvoorkomende grootverbruikers | Veilig op te ruimen |
| :--- | :--- | :--- | :--- |
| `AppData\Local` | Machinegebonden data en caches; wordt niet meegenomen in Roaming Profiles | `Temp`, Teams/Edge/Chrome cache, `Microsoft\Outlook` (`.ost`) | Alleen cache en `Temp`; nooit volledige map verwijderen |
| `AppData\LocalLow` | Data van processen met lage integriteit (sandbox) | Browserplug-ins, Java/Adobe-caches | Cachebestanden voorzichtig opschonen |
| `AppData\Roaming` | Gebruikersinstellingen die wel kunnen meereizen in een domeinomgeving | Outlook-handtekeningen, app-profielen, oude Teams-cache | Alleen bekende cache-submappen; instellingen behouden |
| `Downloads` | Handmatig gedownloade bestanden van de gebruiker | ISO-bestanden, installers, oude exports | Alleen na akkoord van de gebruiker |

> [!VERIFIEER] In Windows 11 kan Microsoft Teams (nieuw) data opslaan onder `%LOCALAPPDATA%\Packages\MSTeams_8wekyb3d8bbwe\LocalCache` in plaats van `%APPDATA%\Microsoft\Teams`. Controleer altijd welke clientversie actief is voordat je caches leegt.

## Profielgrootte meten met PowerShell

Breng eerst in kaart welke gebruikersprofielen en submappen de meeste schijfruimte innemen. Gebruik PowerShell zonder direct bestanden te verwijderen.

```powershell safe
# Top 10 grootste submappen binnen het huidige gebruikersprofiel en AppData\Local
$basis = "$env:USERPROFILE\AppData\Local"
Get-ChildItem -Path $basis -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
    $bytes = (Get-ChildItem -Path $_.FullName -Recurse -File -Force -ErrorAction SilentlyContinue |
        Measure-Object -Property Length -Sum).Sum
    [PSCustomObject]@{
        Map    = $_.Name
        SizeMB = [math]::Round(($bytes / 1MB), 1)
    }
} | Sort-Object SizeMB -Descending | Select-Object -First 10
```

Wil je alle lokale profielen op een gedeeld werkstation (bijvoorbeeld `WS-BALIE-02`) vergelijken en controleren welke accounts al lang niet meer zijn aangemeld, gebruik dan CIM.

```powershell safe
# Overzicht van lokale gebruikersprofielen en laatste gebruiksdatum
Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { -not $_.Special } |
    Select-Object LocalPath, Loaded, LastUseTime |
    Sort-Object LastUseTime
```

## Veilig opruimen van tijdelijke bestanden en oude profielen

Sluit eerst geopende applicaties (zoals Outlook, Teams en browsers) voordat je cache- of `Temp`-mappen opschoont. Verwijder verouderde gebruikersprofielen nooit direct via Verkenner, omdat dan registersleutels achterblijven; gebruik CIM of `sysdm.cpl` (Geavanceerd -> Gebruikersprofielen).

```powershell change
# Tijdelijke bestanden ouder dan 7 dagen opruimen voor de huidige gebruiker
$grens = (Get-Date).AddDays(-7)
Get-ChildItem -Path $env:TEMP -Force -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -lt $grens } |
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
```

```powershell change admin
# Een niet-geladen, verouderd gebruikersprofiel netjes verwijderen inclusief registerverwijzing
$profiel = Get-CimInstance -ClassName Win32_UserProfile |
    Where-Object { $_.LocalPath -eq 'C:\Users\oud.stagiair' -and -not $_.Loaded }

if ($profiel) {
    Remove-CimInstance -InputObject $profiel
}
```

## Voorbeeld

Op werkstation `WS-FIN-04` binnen `contoso.local` meldt een gebruiker dat de `C:`-schijf nog maar 2 GB vrij heeft. De analyse op `AppData\Local` toont direct de boosdoeners:

```text output
Map                       SizeMB
---                       ------
Temp                     14820.4
Microsoft                 9340.2
Packages                  4112.8
Google                    2845.6
D3DSCache                  612.1
CrashDumps                 488.0
NuGet                      215.3
```

Na het opschonen van `Temp` en oude crashdumps en het compacten van de Outlook-cache komt ruim 15 GB vrij zonder verlies van instellingen.

## Veelvoorkomende fouten

- **Een profielmap handmatig verwijderen in `C:\Users`**: hierdoor blijft de SID-sleutel staan onder `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList`, waardoor de gebruiker later een tijdelijk profiel (`TEMP`) krijgt.
- **De volledige map `AppData\Roaming` legen**: hiermee verwijder je ook Outlook-handtekeningen, browserbladwijzers, VPN-profielen en licentieconfiguraties.
- **Een `.ost`-bestand verwijderen terwijl Outlook draait**: dit geeft bestandsvergrendelingsfouten en kan corruptie veroorzaken; sluit Outlook eerst volledig af.
- **Vergeten van Storage Sense of GPO-beleid**: op gedeelde pc's groeit het probleem direct terug als er geen beleid is ingesteld om profielen ouder dan bijvoorbeeld 30 dagen automatisch te verwijderen.

## Controle achteraf

Controleer na het opruimen de beschikbare schijfruimte op `C:` en verifieer of het profiel nog schoon in `Win32_UserProfile` staat.

```powershell safe
# Vrije schijfruimte op C: controleren en profiellijst verifiëren
Get-PSDrive -Name C | Select-Object Name,
    @{Name='UsedGB';Expression={[math]::Round($_.Used / 1GB, 2)}},
    @{Name='FreeGB';Expression={[math]::Round($_.Free / 1GB, 2)}}
```
---
id: windows-font-lettertypen-installeren-problemen-client
title: Lettertypen installeren en fontproblemen oplossen op Windows-clients
category: windows
subcategory: Werkplekbeheer
description: Handleiding om huisstijllettertypen voor alle gebruikers te installeren en beschadigde fontcaches of ontbrekende fonts op Windows op te lossen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, PowerShell, Register, Windows Font Cache]
tags: [fonts, lettertypen, installeren, font cache, ttf, otf, huisstijl, gpo, appdata, troubleshooting, clientbeheer, register]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-gebruikersprofiel-grootte-opruimen-appdata, services-processen-beheren, wsrv-troubleshoot-sfc-dism-component-store, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn - Font management in Windows | https://learn.microsoft.com/en-us/typography/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een bedrijfshuisstijllettertype voor alle gebruikers op een Windows-client geïnstalleerd moet worden, wanneer een font na installatie niet zichtbaar is in Office of PDF-export, of wanneer tekst vervormd wordt weergegeven door een corrupte fontcache.

## Gebruikersfonts versus systeemfonts

Sinds Windows 10 versie 1809 kunnen standaardgebruikers zelf lettertypen installeren zonder beheerdersrechten. Dit gebeurt echter alleen binnen hun eigen profiel. Voor gedeelde pc's en centrale uitrol via Intune of GPO moet het lettertype systeemwijd worden geregistreerd.

| Scope | Bestandsmap | Registersleutel | Zichtbaar voor |
| :--- | :--- | :--- | :--- |
| Alleen huidige gebruiker | `%LOCALAPPDATA%\Microsoft\Windows\Fonts` | `HKCU\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts` | Alleen het ingelogde account |
| Alle gebruikers (systeem) | `C:\Windows\Fonts` | `HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts` | Alle gebruikers en systeemservices |
| Ondersteunde formaten | `.ttf` (TrueType), `.otf` (OpenType), `.ttc` (Collection) | Naam met `(TrueType)` of `(OpenType)` suffix | Windows UI, Office en meeste Win32-apps |

> [!VERIFIEER] In Windows 11 kunnen sommige Store- of MSIX-applicaties en oudere PDF-printers alleen systeemwijde fonts in `C:\Windows\Fonts` lezen. Test bedrijfskritische sjablonen altijd met een standaardgebruikersaccount na uitrol.

## Lettertype scriptmatig voor alle gebruikers installeren

Het alleen kopiëren van een `.ttf`- of `.otf`-bestand naar `C:\Windows\Fonts` is niet voldoende: Windows registreert het lettertype pas echt wanneer ook de bijbehorende registerwaarde onder `HKLM` aanwezig is.

```powershell change admin
# Huisstijllettertype kopiëren naar C:\Windows\Fonts en registreren voor alle gebruikers
$bronBestand = '\\SRV-01\Software\Fonts\ContosoSans-Regular.ttf'
$fontNaam    = 'ContosoSans Regular (TrueType)'
$doelBestand = Join-Path -Path 'C:\Windows\Fonts' -ChildPath (Split-Path $bronBestand -Leaf)
$regPad      = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts'

Copy-Item -Path $bronBestand -Destination $doelBestand -Force
New-ItemProperty -Path $regPad -Name $fontNaam -Value (Split-Path $bronBestand -Leaf) -PropertyType String -Force
```

## Corrupte Windows Font Cache herstellen

Wanneer lettertypen plotseling blokjes tonen, vetgedrukt blijven hangen of nieuw geïnstalleerde fonts niet in Word verschijnen, kan de Windows Font Cache beschadigd zijn. Herbouw deze veilig via de `FontCache`-service.

```powershell change admin
# Windows Font Cache-service stoppen, cachebestanden verwijderen en opnieuw starten
Stop-Service -Name FontCache -Force
Stop-Service -Name FontCache3.0.0.0 -Force -ErrorAction SilentlyContinue

Remove-Item -Path 'C:\Windows\ServiceProfiles\LocalService\AppData\Local\FontCache\*' -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'C:\Windows\System32\FNTCACHE.DAT' -Force -ErrorAction SilentlyContinue

Start-Service -Name FontCache
```

## Voorbeeld

Op werkstation `WS-MKT-07` in `contoso.local` meldt een medewerker dat het huisstijlfont `ContosoSans` wel in de map `C:\Windows\Fonts` staat, maar niet in PowerPoint verschijnt. Controle via PowerShell laat zien dat de registervermelding ontbreekt:

```text output
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts' |
    Select-Object -Property *Contoso*

ContosoSans Regular (TrueType) : ContosoSans-Regular.ttf
Status                         : FontCache Running
```

Na het aanmaken van de registerwaarde en het herstarten van de `FontCache`-service (en opnieuw openen van PowerPoint) is het lettertype direct beschikbaar.

## Veelvoorkomende fouten

- **Alleen dubbelklikken en op "Installeren" klikken**: dit installeert het font standaard per gebruiker; kies in het contextmenu expliciet voor **Installeren voor alle gebruikers** of gebruik een script met beheerdersrechten.
- **Vergeten om applicaties te herstarten**: geopende Office-programma's laden de fontlijst meestal bij het starten; herstart de app of meld de gebruiker opnieuw aan.
- **Geblokkeerde Windows Firewall of `FontCache`-service uitgeschakeld**: als de service `FontCache` op `Disabled` staat, kunnen apps traag opstarten of fonts niet goed weergeven.
- **Verkeerde extensie of beschadigd fontbestand**: controleer of het bestand echt een geldig `.ttf`- of `.otf`-bestand is en geen uitgepakte webfont (`.woff2`), want Windows desktopapplicaties ondersteunen geen `.woff2`.

## Controle achteraf

Verifieer dat het bestand fysiek in `C:\Windows\Fonts` staat, correct in het register is vastgelegd en dat de `FontCache`-service draait.

```powershell safe
# Controleren of het lettertype en de FontCache-service actief zijn
Test-Path 'C:\Windows\Fonts\ContosoSans-Regular.ttf'
Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts' -Name 'ContosoSans Regular (TrueType)'
Get-Service -Name FontCache | Select-Object Name, Status, StartType
```
---
id: windows-shortcut-snelkoppeling-doel-argumenten-beheer
title: Snelkoppelingen beheren met doelpaden, argumenten en PowerShell
category: windows
subcategory: Werkplekbeheer
description: Uitleg over het opbouwen, inspecteren en scriptmatig aanmaken van Windows-snelkoppelingen (.lnk en .url) met doelpaden, werkmap en startparameters.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, PowerShell, WScript.Shell, Group Policy Preferences]
tags: [shortcut, snelkoppeling, lnk, url, doel, target, argumenten, parameters, bureaublad, startmenu, powershell, gpp]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-verkenner-snelkoppelingen-herstarten-explorer, gpupdate-gpresult, cmd-basiscommandos-naslag, windows-kleurcontrast-schaal-dpi-oude-applicaties]
status: practice
errorcodes: []
source: Microsoft Learn - WshShortcut object | https://learn.microsoft.com/en-us/previous-versions/windows/internet-explorer/ie-developer/windows-scripting/xk6kst2k(v=vs.84) | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding wanneer je snelkoppelingen wilt standaardiseren op werkstations, applicaties met specifieke opstartargumenten wilt starten (zoals een bepaald profiel, serveradres of kioskmodus), of defecte snelkoppelingen op het bureaublad en in het Startmenu wilt opsporen.

## Eigenschappen en standaardlocaties van snelkoppelingen

Windows kent hoofdzakelijk `.lnk`-snelkoppelingen voor lokale programma's, mappen en netwerkshares, en `.url`-bestanden voor webadressen. Bij het beheren van werkplekken bepaalt de doelmap of alleen één gebruiker of iedereen de snelkoppeling ziet.

| Eigenschap / Locatie | Betekenis | Praktijkvoorbeeld |
| :--- | :--- | :--- |
| `TargetPath` (Doel) | Het uitvoerbare bestand of de map die geopend wordt | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| `Arguments` (Argumenten) | Extra parameters achter het doelpad | `--app=https://intranet.contoso.local` |
| `WorkingDirectory` (Beginnen in) | De werkmap waaruit het programma start | `C:\Program Files\ContosoERP` |
| `IconLocation` (Pictogram) | Pad naar een `.ico`, `.exe` of `.dll` met index | `C:\Windows\System32\shell32.dll,14` |
| Openbaar bureaublad | Zichtbaar voor alle gebruikers op het systeem | `C:\Users\Public\Desktop` |
| Openbaar Startmenu | Programma's voor alle gebruikers | `C:\ProgramData\Microsoft\Windows\Start Menu\Programs` |

> [!VERIFIEER] Op werkstations met OneDrive Known Folder Move (KFM) staat het persoonlijke bureaublad vaak onder `%USERPROFILE%\OneDrive - Bedrijfsnaam\Desktop`. Gebruik in scripts daarom `[Environment]::GetFolderPath('Desktop')` in plaats van een vast pad.

## Snelkoppeling aanmaken en inspecteren met PowerShell

Met het COM-object `WScript.Shell` maak je vanuit PowerShell betrouwbaar `.lnk`-snelkoppelingen aan, bijvoorbeeld tijdens software-uitrol via Intune of een inlogscript.

```powershell change admin
# Snelkoppeling voor alle gebruikers aanmaken op het openbare bureaublad
$shell     = New-Object -ComObject WScript.Shell
$lnkPad    = 'C:\Users\Public\Desktop\Contoso Intranet.lnk'
$shortcut  = $shell.CreateShortcut($lnkPad)

$shortcut.TargetPath       = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$shortcut.Arguments        = '--app=https://intranet.contoso.local'
$shortcut.WorkingDirectory = 'C:\Program Files (x86)\Microsoft\Edge\Application'
$shortcut.IconLocation     = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe,0'
$shortcut.Description      = 'Opent het Contoso Intranet in app-modus'
$shortcut.WindowStyle      = 1
$shortcut.Save()
```

Bestaande snelkoppelingen kun je op dezelfde manier uitlezen om kapotte doelpaden na een servermigratie snel te vinden.

```powershell safe
# Alle .lnk-bestanden op het openbare bureaublad inspecteren op doelpad en geldigheid
$shell = New-Object -ComObject WScript.Shell
Get-ChildItem -Path 'C:\Users\Public\Desktop\*.lnk' | ForEach-Object {
    $sc = $shell.CreateShortcut($_.FullName)
    [PSCustomObject]@{
        Naam       = $_.Name
        Doel       = $sc.TargetPath
        Argumenten = $sc.Arguments
        DoelBestaat = (Test-Path -Path $sc.TargetPath)
    }
}
```

## Voorbeeld

Na een verhuizing van bestandsserver `SRV-OLD` naar `SRV-01` controleert de beheerder op `WS-ADM-03` welke snelkoppelingen op het openbare bureaublad nog naar een oud pad verwijzen:

```text output
Naam                 Doel                                    Argumenten                             DoelBestaat
----                 ----                                    ----------                             -----------
Contoso Intranet.lnk C:\Program Files (x86)\...\msedge.exe   --app=https://intranet.contoso.local          True
ERP Client.lnk       \\SRV-OLD\Apps\ERP\erpclient.exe        /env:PROD                                    False
Handleidingen.lnk    \\SRV-01\Docs\Handleidingen                                                           True
```

De uitvoer toont direct dat `ERP Client.lnk` nog naar `\\SRV-OLD` wijst en aangepast moet worden (handmatig, per script of via Group Policy Preferences).

## Veelvoorkomende fouten

- **Argumenten in `TargetPath` plaatsen**: via `WScript.Shell` moeten parameters altijd in de eigenschap `Arguments` staan, anders geeft `Save()` een foutmelding of werkt de snelkoppeling niet.
- **Verkeerde `WorkingDirectory` bij legacy-applicaties**: oudere ERP- of boekhoudprogramma's zoeken configuratiebestanden (`.ini`) relatief ten opzichte van de map in **Beginnen in**; als deze leeg of fout is, start de app met ontbrekende instellingen.
- **Spaties in paden zonder aanhalingstekens**: bij het handmatig invullen van het veld **Doel** in Windows-eigenschappen moet een pad met spaties tussen dubbele aanhalingstekens staan, terwijl de argumenten buiten de aanhalingstekens komen.
- **Schrijven naar `C:\Users\Public\Desktop` zonder administratorrechten**: een standaardgebruiker mag hier geen snelkoppelingen toevoegen of wijzigen; gebruik voor gebruikersscripts het eigen bureaublad.

## Controle achteraf

Start de nieuwe snelkoppeling één keer met een testaccount en controleer via PowerShell of `TargetPath`, `Arguments` en `WorkingDirectory` exact overeenkomen met de gewenste configuratie.

```powershell safe
# Specifieke snelkoppeling uitlezen ter verificatie
$sc = (New-Object -ComObject WScript.Shell).CreateShortcut('C:\Users\Public\Desktop\Contoso Intranet.lnk')
$sc | Select-Object FullName, TargetPath, Arguments, WorkingDirectory
```
---
id: windows-verkenner-snelkoppelingen-herstarten-explorer
title: Windows Verkenner beheren, herstarten en snelkoppelingen herstellen
category: windows
subcategory: Windows Verkenner
description: Praktische stappen om een vastgelopen explorer.exe veilig te herstarten, pictogramcaches te vernieuwen en verbroken Snelle toegang-koppelingen te herstellen.
kind: troubleshooting
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, Explorer.exe, PowerShell, Task Manager]
tags: [verkenner, explorer, explorer.exe, taakbalk, taskbar, herstarten, snelle toegang, quick access, icon cache, vastlopen, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [services-processen-beheren, windows-shortcut-snelkoppeling-doel-argumenten-beheer, windows-gebruikersprofiel-grootte-opruimen-appdata, wsrv-troubleshoot-sfc-dism-component-store]
status: practice
errorcodes: []
source: Microsoft Support - Fix problems with File Explorer | https://support.microsoft.com/en-us/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze troubleshootinggids wanneer de Windows-taakbalk, het Startmenu of Windows Verkenner niet meer reageert, wanneer pictogrammen blanco blijven, of wanneer vastgemaakte mappen in **Snelle toegang** (Start in Windows 11) foutmeldingen geven of niet meer willen vastmaken.

## Rol van explorer.exe en veelvoorkomende symptomen

Het proces `explorer.exe` verzorgt niet alleen vensters van Windows Verkenner, maar ook de volledige grafische shell (bureaublad, taakbalk en systeemvak). Het herstarten van `explorer.exe` verhelpt veel UI-problemen zonder dat je de computer hoeft te herstarten en zonder dat openstaande documenten verloren gaan.

| Symptoom | Waarschijnlijke oorzaak | Aanbevolen herstelactie |
| :--- | :--- | :--- |
| Taakbalk of Startmenu reageert niet | Vastgelopen shell-thread of defecte shell-extensie | `explorer.exe` herstarten via Taakbeheer of PowerShell |
| Blanco of verkeerde pictogrammen op bureaublad | Beschadigde lokale pictogramcache (`iconcache_*.db`) | `explorer.exe` stoppen, cachebestanden verwijderen, opnieuw starten |
| Snelle toegang opent traag of loopt vast | Verouderde netwerkshare in `AutomaticDestinations` | Bestanden in `AutomaticDestinations` opschonen |
| Bureaublad is helemaal zwart zonder taakbalk | `explorer.exe` is gecrasht en niet automatisch herstart | Met `Ctrl+Shift+Esc` Taakbeheer openen en `explorer.exe` starten |

> [!VERIFIEER] Handige `shell:`-opdrachten voor `Win+R` zoals `shell:startup` (opstartmap gebruiker), `shell:common startup` (alle gebruikers) en `shell:sendto` werken in zowel Windows 10 als Windows 11, maar het startscherm van Verkenner heet in Windows 11 **Start** in plaats van **Snelle toegang**.

## Windows Verkenner veilig herstarten

Gebruik PowerShell of Opdrachtprompt wanneer de taakbalk niet meer aanklikbaar is. De openstaande Verkenner-vensters sluiten kort en de taakbalk verschijnt binnen enkele seconden opnieuw.

```powershell change
# explorer.exe netjes herstarten voor de huidige gebruikerssessie
Stop-Process -Name explorer -Force
Start-Sleep -Seconds 2
if (-not (Get-Process -Name explorer -ErrorAction SilentlyContinue)) {
    Start-Process explorer.exe
}
```

## Pictogramcache en Snelle toegang herstellen

Wanneer pictogrammen wit blijven of Snelle toegang corrupt is (vaak nadat een netwerkschijf zoals `\\SRV-OLD\Projecten` is verdwenen), herstel je de cachebestanden in het gebruikersprofiel.

```powershell change
# Pictogramcache en vastgelopen Snelle toegang-bestanden veilig resetten
Stop-Process -Name explorer -Force
Start-Sleep -Seconds 2

# 1. Pictogramcache verwijderen
Remove-Item -Path "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache_*.db" -Force -ErrorAction SilentlyContinue

# 2. Snelle toegang (AutomaticDestinations) resetten
$autoDest = "$env:APPDATA\Microsoft\Windows\Recent\AutomaticDestinations\f01b4d95cf55d32a.automaticDestinations-ms"
if (Test-Path -Path $autoDest) {
    Remove-Item -Path $autoDest -Force
}

Start-Process explorer.exe
```

## Voorbeeld

Op werkstation `WS-HR-12` in `contoso.local` blijft Windows Verkenner hangen zodra de gebruiker een map opent. De helpdesk controleert eerst het draaiende `explorer`-proces en herstart de shell:

```text output
Id    ProcessName   WorkingSetMB   StartTime
--    -----------   ------------   ---------
7428  explorer            412.6    02-12-2026 08:14:09

# Na herstart van explorer.exe:
Id    ProcessName   WorkingSetMB   StartTime
--    -----------   ------------   ---------
11840 explorer             84.2    02-12-2026 11:22:41
```

Het geheugengebruik zakt terug naar een normaal niveau en zowel de taakbalk als de mappenlijst reageren weer direct.

## Veelvoorkomende fouten

- **Computer direct hard uitschakelen bij een bevroren taakbalk**: open eerst Taakbeheer met `Ctrl+Shift+Esc` en herstart **Windows Verkenner**, zodat gebruikers hun openstaande werk kunnen opslaan.
- **`iconcache_*.db` proberen te verwijderen terwijl `explorer.exe` nog draait**: de bestanden zijn dan vergrendeld en worden niet vernieuwd; stop `explorer.exe` altijd eerst.
- **Vergeten van een verbroken netwerkverbinding in Snelle toegang**: als een gebruiker een niet-bereikbare UNC-share heeft vastgepind, blijft Verkenner bij elke start wachten op een time-out totdat de koppeling is verwijderd.
- **Structurele crashes negeren**: als `explorer.exe` herhaaldelijk vastloopt, controleer dan de **Event Viewer** (Toepassing-logboek, Event ID `1000`) op een defecte derde-partij shell-extensie (zoals een verouderde PDF- of cloud-sync-plugin) en draai `sfc /scannow`.

## Controle achteraf

Controleer of `explorer.exe` actief draait, of nieuwe cachebestanden automatisch zijn aangemaakt en of er geen nieuwe crashes in het toepassingslogboek staan.

```powershell safe
# Controleren of explorer.exe actief is en recente crashes uitlezen
Get-Process -Name explorer | Select-Object Id, ProcessName, StartTime
Get-WinEvent -FilterHashtable @{LogName='Application'; Id=1000} -MaxEvents 5 -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'explorer\.exe' } |
    Select-Object TimeCreated, Id
```
---
id: windows-kleurcontrast-schaal-dpi-oude-applicaties
title: DPI-schaling, kleurcontrast en compatibiliteit voor oudere applicaties instellen
category: windows
subcategory: Beeldscherm en Toegankelijkheid
description: Oplossingen voor onscherpe of afgesneden vensters van oudere Windows-applicaties op schermen met hoge DPI-schaling en het beheren van kleurcontrastthema's.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows 11, High DPI, Compatibiliteitsmodus, Register]
tags: [dpi, schaling, scaling, onscherp, blurry, kleurcontrast, high contrast, toegankelijkheid, legacy apps, compatibiliteit, appcompatflags, beeldscherm]
wp: [B1-K1-W2, B1-K2-W1, B1-K2-W2]
related: [windows-shortcut-snelkoppeling-doel-argumenten-beheer, windows-font-lettertypen-installeren-problemen-client, gpupdate-gpresult, windows-verkenner-snelkoppelingen-herstarten-explorer]
status: practice
errorcodes: []
source: Microsoft Learn - High DPI Desktop Application Development on Windows | https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze gids wanneer oudere Win32-applicaties (zoals een ERP-client, magazijnsoftware of beheertool) onscherp, te klein of met overlappende knoppen worden weergegeven op moderne laptops met 125% of 150% schaling, of wanneer je kleurcontrastthema's voor toegankelijkheid wilt configureren zonder dat formulieren onleesbaar worden.

## DPI-schalingsmodi en registerwaarden

Windows gebruikt DPI-schaling zodat tekst en knoppen leesbaar blijven op schermen met hoge resolutie (Full HD op 14 inch of 4K-monitoren). Oudere applicaties die niet **DPI-aware** zijn, schalen vaak verkeerd. Je kunt dit per uitvoerbaar bestand overschrijven via **Eigenschappen -> Compatibiliteit -> Hoge DPI-instellingen wijzigen**, of centraal via het register onder `AppCompatFlags\Layers`.

| Instelling in Windows UI | Registerwaarde (`AppCompatFlags\Layers`) | Gedrag en beste toepassing |
| :--- | :--- | :--- |
| Toepassing (`Application`) | `~ HIGHDPIAWARE` | Windows schaalt de app niet; scherp beeld, maar op 4K soms erg klein |
| Systeem (`System`) | `~ DPIUNAWARE` | Windows rendert op 100% en vergroot de bitmap; knoppen passen wel, maar tekst oogt wat wazig |
| Systeem (uitgebreid) (`System (Enhanced)`) | `~ GDIDPISCALING DPIUNAWARE` | Scherpe tekst voor klassieke GDI-apps met behoud van juiste vensterverhoudingen |
| Programma-DPI gebruiken bij aanmelden | Optie in Hoge DPI-dialoog | Helpt bij wisselen tussen laptopscherm (150%) en externe monitor (100%) |

> [!VERIFIEER] In Windows 11 heet "Hoog contrast" onder **Instellingen -> Toegankelijkheid** tegenwoordig **Contrastthema's** (`ms-settings:easeofaccess-highcontrast`). Sommige legacy-applicaties gebruiken vaste kleuren in plaats van systeemkleuren, waardoor tekst in een contrastthema slecht leesbaar kan worden; test dit altijd met de betreffende gebruiker.

## Hoge DPI-instelling per applicatie instellen via PowerShell

Voor centrale uitrol of snelle ondersteuning stel je de compatibiliteitsvlag in voor het exacte pad van het `.exe`-bestand. Gebruik `HKCU` voor één gebruiker of `HKLM` voor alle gebruikers op het werkstation.

```powershell change
# Systeem (uitgebreid) DPI-schaling inschakelen voor een legacy ERP-client voor de huidige gebruiker
$regPad  = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers'
$appPad  = 'C:\Program Files (x86)\ContosoERP\erpclient.exe'

if (-not (Test-Path -Path $regPad)) {
    New-Item -Path $regPad -Force | Out-Null
}

New-ItemProperty -Path $regPad -Name $appPad -Value '~ GDIDPISCALING DPIUNAWARE' -PropertyType String -Force
```

## Kleurcontrast en schaalinstellingen snel openen en uitlezen

Voor toegankelijkheid en beeldschermondersteuning open je direct de juiste Instellingen-pagina's via URI's en controleer je het huidige schaalpercentage en contrastthema via het register.

```powershell safe
# Huidige DPI-waarde (96 = 100%, 120 = 125%, 144 = 150%) en Contrastthema-status uitlezen
$dpi = (Get-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name 'LogPixels' -ErrorAction SilentlyContinue).LogPixels
$hc  = (Get-ItemProperty -Path 'HKCU:\Control Panel\Accessibility\HighContrast' -Name 'Flags' -ErrorAction SilentlyContinue).Flags

[PSCustomObject]@{
    LogPixels         = $dpi
    SchaalPercentage  = if ($dpi) { [math]::Round(($dpi / 96) * 100) } else { 'Standaard (100%)' }
    HighContrastFlags = $hc
}
```

```cmd safe
:: Snel openen van Beeldscherm- en Contrastthema-instellingen via ms-settings URI
start ms-settings:display
start ms-settings:easeofaccess-highcontrast
```

## Voorbeeld

Een medewerker op laptop `WS-LOG-09` (`contoso.local`) koppelt aan een extern 27-inch scherm (100%) terwijl het laptopscherm op 150% staat. De knop **Opslaan** valt weg in `erpclient.exe`. Na het instellen van `~ GDIDPISCALING DPIUNAWARE` toont de controle:

```text output
Name                                              Value
----                                              -----
C:\Program Files (x86)\ContosoERP\erpclient.exe   ~ GDIDPISCALING DPIUNAWARE

LogPixels        : 144
SchaalPercentage : 150
```

Na het volledig sluiten en opnieuw starten van `erpclient.exe` is het lettertype weer scherp en zijn alle knoppen zichtbaar op beide schermen.

## Veelvoorkomende fouten

- **Alleen de snelkoppeling aanpassen in plaats van het doel-`.exe`**: de registerinstelling `AppCompatFlags\Layers` werkt op het volledige pad van het uitvoerbare bestand, niet op een `.lnk`-bestand.
- **Gebruiker niet laten af- en aanmelden na wijzigen van globale schaling**: wanneer je de algemene Windows-schaling wijzigt (bijvoorbeeld van 150% naar 125%), schalen veel oudere apps pas correct na opnieuw aanmelden.
- **Verkeerde DPI-modus kiezen**: `HIGHDPIAWARE` maakt een niet-DPI-aware app vaak extreem klein op een 4K-scherm; probeer bij GDI-gebaseerde Win32-apps eerst **Systeem (uitgebreid)**.
- **Contrastthema per ongeluk ingeschakeld via sneltoets**: gebruikers drukken soms onbedoeld op `Linker-Alt + Linker-Shift + PrintScreen`, waardoor het contrastthema aanspringt; schakel dit weer uit via dezelfde sneltoets of via `ms-settings:easeofaccess-highcontrast`.

## Controle achteraf

Herstart de betreffende applicatie, sleep het venster tussen het primaire en secundaire beeldscherm en controleer of de registervlag correct actief is.

```powershell safe
# Controleren welke compatibiliteits- en DPI-vlaggen actief zijn voor de gebruiker
Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers' -ErrorAction SilentlyContinue
```
