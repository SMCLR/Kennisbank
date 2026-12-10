---
id: windows-godmode-beheertools-msc-overzicht
title: Windows GodMode en beheertools (.msc) overzicht
category: windows
subcategory: Beheertools en MMC
description: Overzicht van Windows GodMode en de belangrijkste MMC-snap-ins (.msc) om systeeminstellingen snel te openen en te beheren.
kind: reference
platform: Windows 10/11, Windows Server 2022/2025
difficulty: beginner
tech: [Windows, MMC, GodMode, Control Panel, PowerShell]
tags: [windows, godmode, msc, mmc, beheertools, compmgmt, devmgmt, diskmgmt, services, gpedit, secpol, control panel]
wp: [B1-K1-W2, B1-K2-W1]
related: [services-processen-beheren, event-viewer-get-winevent-wevtutil, windows-certmgr-computer-gebruiker-certificaten, windows-diskpart-schijfbeheer]
status: general
errorcodes: []
source: Microsoft Learn - Windows Server Administration | https://learn.microsoft.com/en-us/windows-server/administration/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit overzicht om zonder zoeken door menu's direct de juiste Windows-beheerconsole (`.msc`) of alle klassieke Configuratiescherm-instellingen via GodMode te openen tijdens inrichting en storingsoplossing.

## GodMode-map aanmaken

GodMode is een speciale Shell-map die ruim 200 instellingen uit het Configuratiescherm gegroepeerd op één plek toont. Je maakt de map aan door een mapnaam te combineren met de vaste CLSID `{ED7BA470-8E54-465E-825C-99712043E01C}`.

```powershell safe
$pad = Join-Path $env:USERPROFILE 'Desktop\GodMode.{ED7BA470-8E54-465E-825C-99712043E01C}'
New-Item -Path $pad -ItemType Directory -Force
```

Na het aanmaken verandert het pictogram automatisch in het Configuratiescherm-icoon en verdwijnt de extensie achter de punt.

## Belangrijkste .msc-beheertools

Start deze tools via `Win + R` (Uitvoeren), CMD of PowerShell. Veel consoles vereisen verhoogde rechten om wijzigingen op te slaan.

| Snap-in | Nederlandse naam | Waarvoor gebruik je het |
| --- | --- | --- |
| `compmgmt.msc` | Computerbeheer | Gebundelde console voor logboeken, schijven, services en lokale gebruikers |
| `services.msc` | Services | Windows-services starten, stoppen en opstarttype aanpassen |
| `eventvwr.msc` | Logboeken | Systeem-, toepassings- en beveiligingslogboeken onderzoeken |
| `devmgmt.msc` | Apparaatbeheer | Hardwarestatus, stuurprogramma's en onbekende apparaten beheren |
| `diskmgmt.msc` | Schijfbeheer | Partities, schijfletters en volumes beheren |
| `lusrmgr.msc` | Lokale gebruikers en groepen | Lokale accounts en groepslidmaatschappen beheren |
| `gpedit.msc` | Editor voor lokaal groepsbeleid | Lokaal groepsbeleid (GPO) configureren |
| `secpol.msc` | Lokaal beveiligingsbeleid | Wachtwoordbeleid, gebruikersrechten en auditbeleid instellen |
| `certlm.msc` | Computercertificaten | Certificaten van de lokale computer beheren |
| `wf.msc` | Windows Defender Firewall | Inkomende en uitgaande firewallregels met geavanceerde beveiliging |
| `taskschd.msc` | Taakplanner | Geplande taken maken en uitvoergeschiedenis controleren |
| `perfmon.msc` | Prestatiemeter | Live CPU-, geheugen- en schijftellers meten en loggen |

## Snel starten vanaf de opdrachtregel

```cmd safe
mmc compmgmt.msc /computer=SRV-01.contoso.local
```

```powershell safe
Start-Process mmc.exe -ArgumentList 'services.msc' -Verb RunAs
```

> [!VERIFIEER] In Windows 10/11 Home ontbreken `gpedit.msc`, `secpol.msc` en `lusrmgr.msc` standaard. Daarnaast verhuist Microsoft in nieuwere Windows 11-builds geleidelijk onderdelen van het klassieke Configuratiescherm naar de Instellingen-app (`ms-settings:`), waardoor enkele GodMode-koppelingen daarheen doorverwijzen.

## Voorbeeld

Inventariseer op werkplek `WS-01` welke `.msc`-bestanden in `System32` aanwezig zijn en open Computerbeheer gericht op `SRV-01.contoso.local`.

```powershell safe
Get-ChildItem -Path "$env:SystemRoot\System32\*.msc" |
    Select-Object Name, Length |
    Sort-Object Name |
    Select-Object -First 8
```

```text output
Name          Length
----          ------
azman.msc      40960
certlm.msc     45056
certmgr.msc    45056
comexp.msc     41472
compmgmt.msc   45568
devmgmt.msc    44544
diskmgmt.msc   44544
eventvwr.msc   49152
```

## Veelvoorkomende fouten

- **Verkeerde CLSID in GodMode-naam:** Een ontbrekende punt of typefout in `{ED7BA470-8E54-465E-825C-99712043E01C}` levert een gewone lege map op in plaats van de speciale snelkoppeling.
- **Snap-in niet gevonden op Home-editie:** Pogingen om `gpedit.msc` of `lusrmgr.msc` op Windows Home te starten mislukken omdat deze snap-ins alleen in Pro, Enterprise en Server zitten.
- **Alleen-lezen weergave zonder administratorrechten:** Wanneer je `services.msc` of `diskmgmt.msc` als standaardgebruiker opent, zijn knoppen voor wijzigingen uitgeschakeld.
- **Remote MMC geblokkeerd door firewall:** Verbinden met `/computer=SRV-01` mislukt als Remote Management (RPC/WMI) op de doelserver niet is toegestaan.

## Controle achteraf

Controleer of de GodMode-map bestaat en of de standaard MMC-snap-ins bereikbaar zijn.

```powershell safe
Test-Path "$env:USERPROFILE\Desktop\GodMode.{ED7BA470-8E54-465E-825C-99712043E01C}"
Get-Command mmc.exe | Select-Object Name, Source
```
---
id: windows-winget-export-import-werkplek-inrichten
title: Werkplekken standaardiseren met winget export en import
category: windows
subcategory: Softwarebeheer en deployment
description: Softwarepakketten op een referentiewerkplek inventariseren, exporteren naar JSON en geautomatiseerd installeren op nieuwe pc's met winget.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, winget, App Installer, JSON, PowerShell]
tags: [windows, winget, export, import, softwarebeheer, werkplek, deployment, app installer, json, pakketbeheer, provisioning]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W2]
related: [cmd-basiscommandos-naslag, windows-assoc-ftype-bestandskoppelingen-cli, gpupdate-gpresult, wsrv-troubleshoot-sfc-dism-component-store]
status: practice
errorcodes: []
source: Microsoft Learn - Windows Package Manager (winget) | https://learn.microsoft.com/en-us/windows/package-manager/winget/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `winget export` en `winget import` wanneer je meerdere Windows-werkplekken snel en reproduceerbaar wilt voorzien van dezelfde standaardapplicaties zonder elke installer handmatig door te klikken.

## Belangrijkste winget-commando's en opties

| Commando of optie | Functie |
| --- | --- |
| `winget list` | Toont geïnstalleerde applicaties inclusief hun pakket-ID en bron |
| `winget search "naam"` | Zoekt het exacte `PackageIdentifier` in de winget-repository |
| `winget export -o pad.json` | Exporteert ondersteunde geïnstalleerde pakketten naar een JSON-bestand |
| `--include-versions` | Legt ook de exacte versienummers vast in het exportbestand |
| `winget import -i pad.json` | Installeert alle pakketten uit het JSON-bestand automatisch |
| `--accept-package-agreements` | Accepteert licentievoorwaarden van pakketten zonder interactieve prompt |
| `--accept-source-agreements` | Accepteert bronvoorwaarden (zoals `winget` en `msstore`) automatisch |
| `--ignore-unavailable` | Gaat door met de overige pakketten als één pakket niet beschikbaar is |

## Werkplekpakketten exporteren en opschonen

Exporteer op een schoon ingerichte referentiewerkplek de geïnstalleerde pakketten en bewerk de JSON zodat alleen gewenste standaardsoftware overblijft.

```powershell safe
winget export -o C:\Beheer\werkplek-standaard.json --accept-source-agreements
```

Voorbeeld van een opgeschoond sjabloon (`C:\Beheer\werkplek-standaard.json`):

```json safe
{
  "$schema": "https://aka.ms/winget-packages.schema.2.0.json",
  "Sources": [
    {
      "SourceDetails": {
        "Argument": "https://cdn.winget.microsoft.com/cache",
        "Identifier": "Microsoft.Winget.Source_8wekyb3d8bbwe",
        "Name": "winget",
        "Type": "Microsoft.PreIndexed.Package"
      },
      "Packages": [
        { "PackageIdentifier": "7zip.7zip" },
        { "PackageIdentifier": "Notepad++.Notepad++" },
        { "PackageIdentifier": "Mozilla.Firefox" },
        { "PackageIdentifier": "VideoLAN.VLC" }
      ]
    }
  ]
}
```

## Geautomatiseerd importeren op een nieuwe werkplek

Voer de import uit vanuit een verhoogde PowerShell-sessie zodat installers geen herhaalde UAC-prompts geven.

```powershell change admin
winget source update
winget import -i C:\Beheer\werkplek-standaard.json --accept-package-agreements --accept-source-agreements --ignore-unavailable
```

> [!VERIFIEER] `winget` wordt geleverd via het Microsoft-pakket `App Installer`. Op oudere Windows 10-installaties of op Windows Server is `winget` niet altijd voorgeïnstalleerd en moet je App Installer eerst bijwerken of handmatig registreren; ook kan het JSON-schemanummer per winget-versie verschillen.

## Voorbeeld

Uitvoeren van een export en aansluitend importeren op werkplek `WS-01.contoso.local` vanaf een netwerkshare (`\\SRV-01\Software\winget\`).

```powershell change admin
winget import -i \\SRV-01.contoso.local\Software\winget\werkplek-standaard.json --accept-package-agreements --accept-source-agreements
```

```text output
Found 7-Zip [7zip.7zip] Version 24.09
Starting package install...
Successfully installed
Found Notepad++ [Notepad++.Notepad++] Version 8.7.5
Starting package install...
Successfully installed
Found Mozilla Firefox [Mozilla.Firefox] Version 133.0
Starting package install...
Successfully installed
Package is already installed: VideoLAN.VLC
```

## Veelvoorkomende fouten

- **Pakketten ontbreken in de export:** Software die ooit los via een eigen MSI/EXE zonder bekende winget-ID is geïnstalleerd wordt overgeslagen; voeg zulke apps handmatig toe via `winget search`.
- **Script blijft hangen op voorwaarden:** Zonder `--accept-package-agreements` en `--accept-source-agreements` wacht `winget` op invoer van de gebruiker.
- **Microsoft Store-bron geblokkeerd door beleid:** In bedrijfsnetwerken kan `msstore` via GPO of firewall zijn uitgeschakeld; houd je JSON beperkt tot de `winget`-bron.
- **Verouderde lokale pakketindex:** Als de cache oud is, falen hashes of downloads; draai vooraf altijd `winget source update`.

## Controle achteraf

Controleer of alle verwachte pakketten zijn geïnstalleerd en up-to-date zijn.

```powershell safe
winget list --source winget
winget upgrade
```
---
id: windows-certmgr-computer-gebruiker-certificaten
title: Computer- en gebruikerscertificaten beheren met certlm en certmgr
category: windows
subcategory: Certificaten en PKI
description: Verschil tussen computer- en gebruikerscertificaten in Windows en het inspecteren, importeren en verifiëren ervan via MMC en PowerShell.
kind: procedure
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, PKI, X.509, MMC, PowerShell]
tags: [windows, certmgr, certlm, certificaten, pki, x509, ssl, tls, root ca, pfx, certutil, thumbprint]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [windows-godmode-beheertools-msc-overzicht, gpupdate-gpresult, event-viewer-get-winevent-wevtutil, windows-bitlocker-schijfversleuteling]
status: practice
errorcodes: []
source: Microsoft Learn - Active Directory Certificate Services | https://learn.microsoft.com/en-us/windows-server/identity/ad-cs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `certlm.msc`, `certmgr.msc` en de PowerShell `Cert:`-provider om TLS-, VPN-, Wi-Fi- en CA-certificaten in de juiste opslag te plaatsen en verlopen certificaten tijdig op te sporen.

## Certificaatopslag: Computer versus Gebruiker

Windows scheidt certificaten strikt tussen de lokale machine (`LocalMachine`) en de aangemelde gebruiker (`CurrentUser`). Een certificaat in de verkeerde store werkt niet voor de bijbehorende dienst.

| Opslag / Store | MMC-console | PowerShell-pad | Typisch gebruik |
| --- | --- | --- | --- |
| Lokale computer - Persoonlijk | `certlm.msc` (`Personal`) | `Cert:\LocalMachine\My` | IIS/HTTPS-servercertificaten, RDP, machine-VPN, 802.1X computerauth |
| Lokale computer - Vertrouwde basis-CA's | `certlm.msc` (`Trusted Root CAs`) | `Cert:\LocalMachine\Root` | Interne Root CA van `contoso.local` vertrouwen voor alle gebruikers |
| Lokale computer - Tussenliggende CA's | `certlm.msc` (`Intermediate CAs`) | `Cert:\LocalMachine\CA` | Issuing/Subordinate CA-certificaten voor ketenopbouw |
| Huidige gebruiker - Persoonlijk | `certmgr.msc` (`Personal`) | `Cert:\CurrentUser\My` | S/MIME e-mail, gebruikers-VPN, smartcard- of clientauthenticatie |

## Certificaten inspecteren en importeren

Bekijk bestaande certificaten inclusief vervaldatum en `Thumbprint`:

```powershell safe
Get-ChildItem Cert:\LocalMachine\My |
    Select-Object Subject, NotAfter, HasPrivateKey, Thumbprint |
    Sort-Object NotAfter
```

Importeer een publiek Root CA-certificaat (`.cer`) in de computeropslag en een servercertificaat met privésleutel (`.pfx`) in `LocalMachine\My`:

```powershell change admin
Import-Certificate -FilePath C:\Beheer\contoso-root-ca.cer -CertStoreLocation Cert:\LocalMachine\Root

$wachtwoord = Read-Host -Prompt 'PFX-wachtwoord' -AsSecureString
Import-PfxCertificate -FilePath C:\Beheer\srv01-tls.pfx -CertStoreLocation Cert:\LocalMachine\My -Password $wachtwoord
```

Alternatief met het ingebouwde `certutil` in CMD:

```cmd safe
certutil -store My
```

> [!VERIFIEER] De cmdlets `Import-Certificate` en `Import-PfxCertificate` komen uit de Windows `PKI`-module. Op domeinleden kunnen Root CA-certificaten die via Group Policy worden uitgerold lokale aanpassingen bij een `gpupdate` overschrijven of opnieuw plaatsen.

## Voorbeeld

Controleer op `SRV-01.contoso.local` welke computercertificaten binnen 60 dagen verlopen zodat je verlenging kunt inplannen.

```powershell safe
$grens = (Get-Date).AddDays(60)
Get-ChildItem Cert:\LocalMachine\My |
    Where-Object { $_.NotAfter -lt $grens } |
    Format-Table Subject, NotAfter, Thumbprint -AutoSize
```

```text output
Subject                         NotAfter            Thumbprint
-------                         --------            ----------
CN=srv-01.contoso.local         15-01-2027 09:30:00 A4F91C2B8E701D3490AB12CD34EF567890AB12CD
CN=intranet.contoso.local       28-01-2027 14:00:00 7C3E9012B4D56F890123456789ABCDEF01234567
```

## Veelvoorkomende fouten

- **Certificaat in `CurrentUser` geplaatst in plaats van `LocalMachine`:** Services zoals IIS of RDP lezen uitsluitend uit `Cert:\LocalMachine\My` en zien gebruikerscertificaten niet.
- **Ontbrekende privésleutel (`HasPrivateKey: False`):** Wanneer alleen een `.cer` wordt geïmporteerd in plaats van een `.pfx`, kan een webserver geen TLS-verbinding opzetten.
- **Onvolledige certificaatketen:** Als het tussenliggende CA-certificaat ontbreekt in `Cert:\LocalMachine\CA`, geven browsers alsnog een vertrouwenswaarschuwing ondanks een bekende Root CA.
- **Service-account mist leesrechten op privésleutel:** Zelfs als het certificaat in `LocalMachine\My` staat, moet het service-account via `certlm.msc` (Alle taken - Persoonlijke sleutels beheren) leesrechten hebben.

## Controle achteraf

Verifieer of het geïmporteerde certificaat aanwezig is en of de volledige vertrouwensketen geldig is.

```powershell safe
$cert = Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.Subject -like '*srv-01.contoso.local*' }
$cert | Select-Object Subject, Issuer, NotAfter, HasPrivateKey
Test-Certificate -Cert $cert
```
---
id: windows-taskkill-stop-process-vastgelopen-apps
title: Vastgelopen processen beëindigen met taskkill en Stop-Process
category: windows
subcategory: Procesbeheer en troubleshooting
description: Vastgelopen programma's en hangende processen opsporen en geforceerd afsluiten op lokale of externe Windows-systemen met tasklist, taskkill en Stop-Process.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: beginner
tech: [Windows, CMD, PowerShell, taskkill, tasklist]
tags: [windows, taskkill, tasklist, stop-process, get-process, processen, pid, vastgelopen, troubleshooting, cli, cmd, powershell]
wp: [B1-K2-W1, B1-K2-W2]
related: [services-processen-beheren, cmd-basiscommandos-naslag, event-viewer-get-winevent-wevtutil, windows-godmode-beheertools-msc-overzicht]
status: general
errorcodes: []
source: Microsoft Learn - taskkill | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/taskkill | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `taskkill` (CMD) of `Stop-Process` (PowerShell) wanneer een applicatie niet meer reageert, Taakbeheer zelf traag is of je een hangend proces op een externe werkplek of server direct wilt afsluiten.

## Overzicht van parameters en equivalenten

| CMD (`taskkill`) | PowerShell (`Stop-Process`) | Betekenis |
| --- | --- | --- |
| `/PID 4812` | `-Id 4812` | Sluit één specifiek proces op basis van zijn Process ID (PID) |
| `/IM notepad.exe` | `-Name notepad` | Sluit alle instanties met deze procesnaam (PowerShell zonder `.exe`) |
| `/F` | `-Force` | Dwingt onmiddellijke beëindiging af zonder netjes afsluitsignaal |
| `/T` | *(handmatig via CIM/WMI)* | Beëindigt het proces inclusief alle onderliggende kindprocessen (boom) |
| `/FI "STATUS eq NOT RESPONDING"` | `Where-Object { -not $_.Responding }` | Filtert gericht op vastgelopen vensterapplicaties |
| `/S 10.20.10.5` | `Invoke-Command -ComputerName ...` | Voert de actie uit op een extern Windows-systeem |

## Vastgelopen processen opsporen en stoppen

Zoek eerst de juiste PID of filter op applicaties die niet meer reageren:

```cmd safe
tasklist /FI "STATUS eq NOT RESPONDING"
```

```powershell safe
Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and -not $_.Responding } |
    Select-Object Id, ProcessName, MainWindowTitle
```

Beëindig het proces netjes of geforceerd inclusief kindprocessen:

```cmd change admin
taskkill /PID 4812 /T /F
taskkill /F /FI "STATUS eq NOT RESPONDING"
```

```powershell change admin
Stop-Process -Id 4812 -Force
```

> [!VERIFIEER] Voor `taskkill /S <host>` op afstand zijn lokale beheerdersrechten en open WMI/RPC-firewallregels op het doelsysteem nodig. Beveiligde systeemprocessen (Protected Process Light, zoals antivirus- en beveiligingsprocessen) weigeren beëindiging ook met `/F` en administratorrechten.

## Voorbeeld

Op werkplek `WS-01` (IP `10.20.10.5`) hangt Microsoft Excel inclusief een vastgelopen invoegtoepassing. Je zoekt de PID op en beëindigt de volledige procesboom.

```cmd change admin
tasklist /FI "IMAGENAME eq EXCEL.EXE"
taskkill /PID 6140 /T /F
```

```text output
Image Name                     PID Session Name        Session#    Mem Usage
========================= ======== ================ =========== ============
EXCEL.EXE                     6140 Console                    1    412.640 K

SUCCESS: The process with PID 6188 (child process of PID 6140) has been terminated.
SUCCESS: The process with PID 6140 (child process of PID 3024) has been terminated.
```

## Veelvoorkomende fouten

- **Extensie `.exe` meegeven bij `Stop-Process -Name`:** `taskkill /IM chrome.exe` verwacht `.exe`, maar `Stop-Process -Name chrome` faalt juist als je `.exe` toevoegt.
- **Te breed afsluiten met `/IM`:** Op een RDS- of terminalserver sluit `taskkill /IM app.exe /F` het proces voor alle aangemelde gebruikers tegelijk; filter eerst op sessie of gebruik de specifieke `/PID`.
- **Gegevensverlies door direct `/F` te gebruiken:** Geforceerd afsluiten slaat geopende documenten niet op; probeer bij kantoortoepassingen eerst zonder `/F` tenzij het proces volledig vastzit.
- **Vergeten van `/T` bij processen met helpers:** Sommige applicaties (zoals browsers of installers) laten hangende kindprocessen actief die bestanden vergrendeld houden; gebruik `/T` om de hele boom te stoppen.

## Controle achteraf

Controleer of de PID en eventuele kindprocessen daadwerkelijk uit het geheugen zijn verdwenen.

```powershell safe
Get-Process -Name excel -ErrorAction SilentlyContinue
```
---
id: windows-assoc-ftype-bestandskoppelingen-cli
title: Bestandskoppelingen bekijken en instellen met assoc en ftype
category: windows
subcategory: Shell en bestandskoppelingen
description: Bestandsextensies en gekoppelde programma-opdrachten uitlezen, aanpassen en herstellen vanaf de opdrachtregel met assoc en ftype.
kind: command
platform: Windows 10/11, Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows, CMD, assoc, ftype, Register]
tags: [windows, assoc, ftype, bestandskoppelingen, file associations, extensies, cli, cmd, progid, userchoice, dism, register]
wp: [B1-K1-W2, B1-K2-W1]
related: [cmd-basiscommandos-naslag, windows-winget-export-import-werkplek-inrichten, windows-taskkill-stop-process-vastgelopen-apps, wsrv-troubleshoot-sfc-dism-component-store]
status: general
errorcodes: []
source: Microsoft Learn - ftype | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ftype | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik `assoc` en `ftype` om in Windows te onderzoeken welk programma standaard bij een bestandsextensie hoort en om klassieke systeemkoppelingen (zoals `.log`, `.bat` of eigen scriptextensies) vanaf de opdrachtregel te herstellen of in te stellen.

## Werking van assoc en ftype

Windows werkt voor klassieke bestandskoppelingen in twee stappen in `HKEY_CLASSES_ROOT`: eerst koppelt `assoc` een extensie aan een bestandstype (`ProgID`), daarna bepaalt `ftype` welk uitvoerbaar bestand dat type opent.

| Commando | Werking | Voorbeeld |
| --- | --- | --- |
| `assoc .ext` | Toont het gekoppelde bestandstype voor een extensie | `assoc .txt` geeft `.txt=txtfile` |
| `assoc .ext=Type` | Koppelt een extensie aan een bestandstype | `assoc .log=logbestand` |
| `assoc .ext=` | Verwijdert de extensiekoppeling uit het register | `assoc .xyz=` |
| `ftype Type` | Toont de uitvoeropdracht van het bestandstype | `ftype txtfile` |
| `ftype Type="pad" "%1" %*` | Stelt het programma in (`%1` is het geopende bestand, `%*` overige argumenten) | `ftype logbestand="C:\Program Files\Notepad++\notepad++.exe" "%1"` |

## Koppelingen uitlezen en aanpassen

Omdat `assoc` en `ftype` ingebouwde CMD-commando's zijn, roep je ze direct in `cmd.exe` aan (of vanuit PowerShell via `cmd /c`).

```cmd safe
assoc .txt
ftype txtfile
```

Een nieuwe koppeling aanmaken voor `.log`-bestanden (verhoogde CMD vereist):

```cmd change admin
ftype logbestand="C:\Program Files\Notepad++\notepad++.exe" "%1"
assoc .log=logbestand
```

Standaardkoppelingen op werkplekniveau exporteren voor uitrol via Groepsbeleid:

```cmd safe
dism /Online /Export-DefaultAppAssociations:C:\Beheer\AppAssoc.xml
```

> [!VERIFIEER] In Windows 10 en 11 gebruikt Verkenner voor veelvoorkomende extensies (zoals `.pdf`, `.html` en `.txt`) een gehashte `UserChoice`-sleutel per gebruiker in `HKCU`. Daardoor overschrijven `assoc` en `ftype` een bestaande gebruikerskeuze in de GUI niet; gebruik voor centrale uitrol `DISM /Export-DefaultAppAssociations` met de GPO-instelling voor standaardkoppelingen.

## Voorbeeld

Controleer op `WS-01` de huidige koppeling van `.log`, koppel `.log` aan Notepad++ en verifieer het resultaat.

```cmd change admin
assoc .log
ftype logbestand="C:\Program Files\Notepad++\notepad++.exe" "%1"
assoc .log=logbestand
ftype logbestand
```

```text output
.log=txtfile
logbestand="C:\Program Files\Notepad++\notepad++.exe" "%1"
.log=logbestand
logbestand="C:\Program Files\Notepad++\notepad++.exe" "%1"
```

## Veelvoorkomende fouten

- **Commando's rechtstreeks in PowerShell typen:** `assoc` en `ftype` zijn interne CMD-commando's en geen losse `.exe`-bestanden; in PowerShell moet je `cmd /c assoc .log` gebruiken.
- **Vergeten van aanhalingstekens rond `"%1"`:** Zonder dubbele aanhalingstekens gaan bestandspaden met spaties (zoals `C:\Users\Jan de Vries\test.log`) stuk bij het openen.
- **Geen administratorrechten bij wijzigen:** Zonder verhoogde prompt geeft `assoc` of `ftype` een melding `Access is denied` omdat er naar `HKEY_LOCAL_MACHINE\SOFTWARE\Classes` wordt geschreven.
- **Verwachten dat Verkenner `UserChoice` negeert:** Als een gebruiker eerder via *Openen met - Altijd gebruiken* een app koos, blijft Windows die voorkeur aanhouden ondanks aanpassingen met `assoc`/`ftype`.

## Controle achteraf

Controleer zowel de extensiekoppeling als de uitvoeropdracht in CMD en test of het bestand zonder foutmelding opent.

```cmd safe
assoc .log
ftype logbestand
```
