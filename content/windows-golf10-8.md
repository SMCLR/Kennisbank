---
id: win-ui-windows-11-contextmenu-taakbalk-tweaks
title: Windows 11 taakbalk, Snap Layouts en klassiek contextmenu beheren
category: windows
subcategory: Windows 11 Beheer
description: Configureer de taakbalkuitlijning, Snap Layouts en het klassieke rechtermuisknopmenu op zakelijke Windows 11-werkplekken via PowerShell en het register.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows, Windows 11, PowerShell, Register]
tags: [windows-11, taakbalk, snap-layouts, contextmenu, explorer, register, werkplekbeheer, ui-tweaks, hkcu, gebruikersprofiel]
wp: [B1-K1-W1, P2-K1-W2]
related: [windows-virtuele-bureaubladen-vensterbeheer-sneltoetsen, win-ui-multiple-monitors-displayswitch-cli, win-ui-accessibility-live-captions-voice-access]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een migratie naar Windows 11 vragen gebruikers en beheerders regelmatig om een consistente werkplekindeling: de taakbalk links uitgelijnd, minder afleidende knoppen zoals Widgets, en directe toegang tot het klassieke contextmenu zonder extra klik op **Meer opties weergeven**. In dit artikel lees je hoe je deze Windows 11-interfaceopties gecontroleerd instelt voor het huidige gebruikersprofiel via PowerShell en het register.

## Belangrijkste onderdelen en parameters

De meeste persoonlijke Windows 11-shellinstellingen staan onder `HKCU` en worden door `explorer.exe` gelezen bij het aanmelden of herstarten van Verkenner.

| Onderdeel | Registerpad (`HKCU:\...`) | Waarde / Sleutel | Betekenis |
| --- | --- | --- | --- |
| Taakbalkuitlijning | `Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced` | `TaskbarAl` (DWORD) | `0` = links uitgelijnd, `1` = gecentreerd |
| Widgets-knop | `Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced` | `TaskbarDa` (DWORD) | `0` = verbergen, `1` = tonen |
| Zoekvak op taakbalk | `Software\Microsoft\Windows\CurrentVersion\Search` | `SearchboxTaskbarMode` (DWORD) | `0` = verborgen, `1` = pictogram, `2` = zoekvak |
| Snap Layouts flyout | `Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced` | `EnableSnapAssistFlyout` (DWORD) | `1` = Snap-menu bij hover over maximaliseerknop |
| Klassiek contextmenu | `Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32` | `(Default)` = `""` | Schakelt direct het volledige klassieke menu in |

Tip voor incidenteel gebruik zonder registerwijziging: houd **Shift** ingedrukt tijdens rechtsklikken (of druk op **Shift + F10**) om eenmalig het klassieke contextmenu te openen.

## Stappenplan en commando's

Lees eerst de huidige taakbalk- en Snap-waarden uit voordat je iets aanpast.

```powershell safe
# Huidige taakbalk- en Snap-instellingen inspecteren
$advPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Get-ItemProperty -Path $advPath -Name TaskbarAl, TaskbarDa, EnableSnapAssistFlyout -ErrorAction SilentlyContinue |
    Select-Object TaskbarAl, TaskbarDa, EnableSnapAssistFlyout
```

Pas daarna de taakbalkuitlijning aan naar links, verberg Widgets, schakel Snap Layouts in en activeer het klassieke contextmenu voor de ingelogde gebruiker.

```powershell change
# Taakbalk links uitlijnen, Widgets verbergen en Snap Layouts inschakelen
$advPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Set-ItemProperty -Path $advPath -Name "TaskbarAl" -Type DWord -Value 0
Set-ItemProperty -Path $advPath -Name "TaskbarDa" -Type DWord -Value 0
Set-ItemProperty -Path $advPath -Name "EnableSnapAssistFlyout" -Type DWord -Value 1

# Klassiek contextmenu activeren via HKCU CLSID-overschrijving
$clsidPath = "HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32"
New-Item -Path $clsidPath -Force | Out-Null
Set-ItemProperty -Path $clsidPath -Name "(Default)" -Value ""

# Windows Verkenner herstarten om wijzigingen direct toe te passen
Stop-Process -Name explorer -Force
```

Wil je het standaard Windows 11-contextmenu later herstellen, verwijder dan de aangemaakte CLSID-sleutel en herstart `explorer.exe`.

```powershell change
# Standaard Windows 11-contextmenu herstellen
Remove-Item -Path "HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}" -Recurse -Force -ErrorAction SilentlyContinue
Stop-Process -Name explorer -Force
```

## Voorbeeld

Na het uitlezen van de instellingen zie je de actieve DWORD-waarden voor het huidige gebruikersprofiel.

```text output
TaskbarAl TaskbarDa EnableSnapAssistFlyout
--------- --------- ----------------------
        0         0                      1
```

De taakbalk staat nu links uitgelijnd (`0`), Widgets zijn verborgen (`0`) en het Snap Layouts-menu verschijnt wanneer je de muis boven de maximaliseerknop van een venster houdt (`1`).

## Veelvoorkomende fouten

- **Verkenner niet herstart na wijziging**: de CLSID-aanpassing voor het klassieke contextmenu wordt pas actief na het herstarten van `explorer.exe` of opnieuw aanmelden.
- **Geen lege standaardwaarde gezet op `InprocServer32`**: als alleen de sleutel bestaat maar `(Default)` op `(value not set)` blijft staan, negeert Windows 11 de overschrijving en blijft het compacte menu actief.
- **Uitvoeren als administrator in een ander account**: omdat de waarden in `HKCU` staan, pas je bij "Als administrator uitvoeren" met een apart beheeraccount het profiel van de beheerder aan in plaats van de eindgebruiker.
- **Conflicterend Intune- of GPO-beleid**: als Intune of Group Policy bijvoorbeeld Widgets of taakbalkinstellingen afdwingt, overschrijft het beleid lokale `HKCU`-aanpassingen bij de volgende beleidsvernieuwing.

## Controle achteraf

Controleer zowel de `HKCU`-registerwaarden als het bestaan van de `InprocServer32`-sleutel en test rechtsklikken op het bureaublad.

```powershell safe
# Verifiëren of het klassieke contextmenu actief is ingesteld
Test-Path "HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32"
Get-ItemProperty -Path "HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32" | Select-Object "(default)"
```

---
id: win-ui-multiple-monitors-displayswitch-cli
title: Schermmodi snel schakelen met DisplaySwitch.exe en sneltoetsen
category: windows
subcategory: Windows 11 Beheer
description: Schakel razendsnel tussen Dupliceren, Uitbreiden en Alleen tweede scherm op Windows 10/11 met DisplaySwitch.exe, sneltoetsen en beeldschermcontroles.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, PowerShell]
tags: [displayswitch, meerdere-monitoren, beeldscherm, dupliceren, uitbreiden, win-p, cli, dockingstation, presentatie, sneltoetsen]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-externe-monitor-dock-diagnose, windows-virtuele-bureaubladen-vensterbeheer-sneltoetsen, win-ui-windows-11-contextmenu-taakbalk-tweaks]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Werkplekken met laptops, dockingstations of vergaderruimteschermen vereisen vaak een snelle wissel tussen schermmodi. Wanneer een extern scherm zwart blijft of de gebruikersinterface buiten beeld staat, kun je niet altijd via Instellingen klikken. Met het ingebouwde hulpprogramma `DisplaySwitch.exe` en vaste Windows-sneltoetsen schakel je direct en scriptbaar tussen alle weergavemodi.

## Belangrijkste onderdelen en parameters

`DisplaySwitch.exe` staat in `C:\Windows\System32\` en accepteert exact vier schakelvlaggen zonder extra bevestiging.

| Parameter / Sneltoets | Modus in Windows | Praktisch gebruik |
| --- | --- | --- |
| `DisplaySwitch.exe /internal` | Alleen pc-scherm | Schakelt externe schermen uit; handig bij kapotte beamer of vastgelopen dock |
| `DisplaySwitch.exe /clone` | Dupliceren | Toont hetzelfde beeld op beide schermen tijdens presentaties |
| `DisplaySwitch.exe /extend` | Uitbreiden | Standaard werkplekmodus met apart bureaublad per monitor |
| `DisplaySwitch.exe /external` | Alleen tweede scherm | Schakelt het laptopscherm uit bij gebruik met gesloten klep of groot extern scherm |
| `Win + P` | Projecteren-zijbalk | Interactief wisselen met pijltjestoetsen en Enter |
| `Win + Shift + Pijl-links/rechts` | Venster verplaatsen | Verplaatst het actieve venster direct naar de vorige of volgende monitor |

## Stappenplan en commando's

Controleer eerst welke monitoren Windows op dit moment herkent via PowerShell.

```powershell safe
# Aangesloten monitoren en status opvragen
Get-PnpDevice -Class Monitor | Select-Object Status, FriendlyName, InstanceId
```

Schakel vervolgens direct naar de gewenste schermmodus vanuit de Opdrachtprompt, PowerShell of het dialoogvenster Uitvoeren (`Win + R`).

```cmd safe
:: Overschakelen naar uitgebreid bureaublad
DisplaySwitch.exe /extend

:: Overschakelen naar dupliceren voor een presentatie
DisplaySwitch.exe /clone

:: Terugvallen op alleen het interne laptopscherm
DisplaySwitch.exe /internal

:: Alleen het externe scherm gebruiken
DisplaySwitch.exe /external
```

Voor gebruikers die vaak wisselen tussen een vaste werkplek en een vergaderruimte kun je snelkoppelingen op het bureaublad aanmaken met `DisplaySwitch.exe /extend` of `/clone` als doel, zodat één dubbelklik volstaat.

```powershell safe
# Huidige resolutie en actieve beeldschermadapters controleren
Get-CimInstance -ClassName Win32_VideoController |
    Select-Object Name, Status, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate
```

## Voorbeeld

Bij het opvragen van de aangesloten monitoren op een laptop met USB-C-dock zie je zowel het interne paneel als de externe monitor.

```text output
Status FriendlyName             InstanceId
------ ------------             ----------
OK     Integrated Monitor       DISPLAY\AUO839D\4&29A1F8B0&0&UID8388688
OK     Dell U2723QE (DisplayPort) DISPLAY\DELA1D2\4&29A1F8B0&0&UID4352
```

Wanneer de externe monitor hier status `OK` heeft maar geen beeld toont, herstelt `DisplaySwitch.exe /extend` of een wissel via `/internal` en daarna `/extend` de uitvoer vaak zonder herstart.

## Veelvoorkomende fouten

- **`/external` uitvoeren terwijl geen tweede monitor is gedetecteerd**: Windows negeert de opdracht of valt terug op het interne scherm; controleer eerst of de monitor in `Get-PnpDevice -Class Monitor` verschijnt.
- **Verkeerde schakelaar gebruiken (zoals `/duplicate` in plaats van `/clone`)**: `DisplaySwitch.exe` geeft geen foutmelding in de console, maar opent alleen de grafische `Win + P`-zijbalk zonder te wisselen.
- **Snelkoppeling uitvoeren vanuit een niet-interactieve sessie**: `DisplaySwitch.exe` vereist een actieve gebruikerssessie op de console; via een achtergrondscript of externe WinRM-sessie wijzigt de weergave niet.
- **Schaling en vensterposities verspringen bij `/clone`**: bij dupliceren kiest Windows de hoogste gezamenlijke resolutie van beide schermen, wat op een 4K-laptop met een Full HD-beamer tot vergrote pictogrammen leidt.

## Controle achteraf

Controleer na het schakelen met PowerShell hoeveel actieve schermen Windows momenteel aanstuurt via de .NET `System.Windows.Forms.Screen`-klasse.

```powershell safe
# Aantal actieve schermen en hun resolutie verifiëren
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Screen]::AllScreens |
    Select-Object DeviceName, Primary, @{Name='Resolutie';Expression={"$($_.Bounds.Width)x$($_.Bounds.Height)"}}
```

---
id: win-ui-accessibility-live-captions-voice-access
title: Live Ondertiteling, Hoog Contrast en Spraaktoegang inrichten in Windows 11
category: windows
subcategory: Windows 11 Beheer
description: Richt Windows 11-toegankelijkheidsfuncties zoals Live Ondertiteling, Contrastthema's en Spraaktoegang in en controleer de status op zakelijke werkplekken.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows, Windows 11, PowerShell]
tags: [toegankelijkheid, accessibility, live-captions, live-ondertiteling, hoog-contrast, voice-access, spraaktoegang, ms-settings, werkplek, inclusie]
wp: [B1-K1-W1, P2-K1-W2]
related: [windows-toegankelijkheid-verteller-vergrootglas-werkplek, win-ui-windows-11-contextmenu-taakbalk-tweaks, win-ui-multiple-monitors-displayswitch-cli]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows 11 bevat krachtige ingebouwde toegankelijkheidsfuncties die zonder aanvullende licenties werken: **Live Ondertiteling** (lokale spraak-naar-tekst voor alle systeemaudio), **Contrastthema's** (voorheen Hoog Contrast) en **Spraaktoegang** (volledige bediening van Windows met spraakopdrachten). Als werkplekbeheerder moet je deze functies snel kunnen activeren, controleren en ondersteunen bij gebruikers met een visuele, auditieve of motorische ondersteuningsbehoefte.

## Belangrijkste onderdelen en parameters

Elke toegankelijkheidsfunctie in Windows 11 heeft een directe sneltoets en een bijbehorende `ms-settings:`-URI waarmee je meteen op de juiste instellingenpagina uitkomt.

| Functie | Sneltoets | Instellingen-URI | Werking |
| --- | --- | --- | --- |
| Live Ondertiteling | `Win + Ctrl + L` | `ms-settings:easeofaccess-closedcaptioning` | Ondertitelt systeem- en microfoonaudio lokaal op het apparaat |
| Contrastthema's | `Alt links + Shift links + Print Screen` | `ms-settings:easeofaccess-highcontrast` | Schakelt een contrastrijk kleurenpalet in voor tekst en vensters |
| Spraaktoegang (Voice Access) | `Win + Ctrl + S` (of `voiceaccess.exe`) | `ms-settings:easeofaccess-speechrecognition` | Bedient knoppen, menu's en dicteren via lokale spraakherkenning |
| Toegankelijkheidsmenu | `Win + U` | `ms-settings:easeofaccess` | Opent het centrale overzicht van alle toegankelijkheidsopties |

Let op: Live Ondertiteling en Spraaktoegang downloaden bij het eerste gebruik een lokaal spraakmodel voor de gekozen taal. Daarna werkt de verwerking volledig op de client zelf.

## Stappenplan en commando's

Open de gewenste instellingenpagina direct vanuit PowerShell of Uitvoeren (`Win + R`) om een gebruiker op afstand gericht te helpen.

```powershell safe
# Instellingen voor Bijschriften (Live Ondertiteling) openen
Start-Process "ms-settings:easeofaccess-closedcaptioning"

# Instellingen voor Contrastthema's openen
Start-Process "ms-settings:easeofaccess-highcontrast"

# Instellingen voor Spraak en Spraaktoegang openen
Start-Process "ms-settings:easeofaccess-speechrecognition"
```

Controleer via het register of Hoog Contrast actief is en welke taalpakketten op het systeem zijn geïnstalleerd voor spraakfuncties.

```powershell safe
# Controleren of Hoog Contrast actief is (Flags bit 1 = actief)
$hc = Get-ItemProperty -Path "HKCU:\Control Panel\Accessibility\HighContrast"
[PSCustomObject]@{
    HoogContrastActief = [bool]($hc.Flags -band 1)
    Thema              = $hc."High Contrast Scheme"
}

# Geïnstalleerde gebruikers- en spraaktalen opvragen
Get-WinUserLanguageList | Select-Object LanguageTag, LocalizedName, Autonym
```

Controleer of de microfoon en audio-uitvoerapparaten beschikbaar zijn, omdat Spraaktoegang en microfoonondertiteling hier direct van afhankelijk zijn.

```powershell safe
# Actieve audio-eindpunten (luidsprekers en microfoons) tonen
Get-PnpDevice -Class AudioEndpoint -Status OK | Select-Object FriendlyName, Status
```

## Voorbeeld

Hieronder zie je de uitvoer van de statuscontrole voor Hoog Contrast en de aanwezige audio-eindpunten op een Windows 11-werkstation.

```text output
HoogContrastActief Thema
------------------ -----
              True Nachtelijke hemel

FriendlyName                           Status
------------                           ------
Luidsprekers (Realtek(R) Audio)        OK
Microfoonmatrix (Intel Smart Sound)    OK
```

In dit voorbeeld is het contrastthema **Nachtelijke hemel** actief en beschikt de werkplek over een werkende microfoonmatrix voor Spraaktoegang.

## Veelvoorkomende fouten

- **Geen internetverbinding bij eerste activatie van Live Ondertiteling of Spraaktoegang**: hoewel de spraakherkenning lokaal draait, moet Windows bij de eerste keer inschakelen eenmalig het spraakmodel downloaden van Microsoft.
- **Microfoontoegang geblokkeerd door privacybeleid**: als Intune of privacy-instellingen microfoontoegang voor bureaublad-apps blokkeren, kan Spraaktoegang geen opdrachten ontvangen.
- **Oudere Windows 11-build (21H2)**: zowel Live Ondertiteling als Spraaktoegang zijn geïntroduceerd vanaf Windows 11 22H2; controleer met `winver` of de client up-to-date is.
- **Verwarring tussen Spraaktypen (`Win + H`) en Spraaktoegang**: `Win + H` dicteert alleen tekst in een tekstveld, terwijl Spraaktoegang ook vensters, klikken en scrollen bestuurt.

## Controle achteraf

Controleer na het inschakelen of de processen voor Live Ondertiteling (`LiveCaptions`) of Spraaktoegang (`VoiceAccess`) actief draaien in de gebruikerssessie.

```powershell safe
# Controleren of Live Ondertiteling of Spraaktoegang actief draait
Get-Process -Name LiveCaptions, VoiceAccess -ErrorAction SilentlyContinue |
    Select-Object Name, Id, StartTime
```

---
id: win-print-universal-print-cloud-printers
title: Microsoft Universal Print gebruiken op Windows 11-clients
category: windows
subcategory: Windows 11 Beheer
description: Koppel en controleer cloudprinters via Microsoft Universal Print op Microsoft Entra ID-gekoppelde Windows 11-clients zonder lokale printserver of drivers.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Windows, Windows 11, Universal Print, Microsoft Entra ID, PowerShell]
tags: [universal-print, cloud-printing, printen, microsoft-entra-id, driverloos, intune, get-printer, werkplekbeheer, ipp, microsoft-365]
wp: [B1-K1-W1, B1-K1-W3]
related: [win-print-ipp-class-driver-modern-printing, windows-printerbeheer-powershell, windows-printer-tcpip-poort-wds-vs-standaardpoort]
status: practice
errorcodes: []
source: Microsoft Learn Universal Print-documentatie | https://learn.microsoft.com/en-us/universal-print/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel afdrukken vereist een on-premises printserver, SMB-shares en fabrikantspecifieke printerdrivers die regelmatig conflicten of beveiligingsrisico's opleveren. Met **Microsoft Universal Print** drukken Windows 11-clients rechtstreeks via HTTPS en IPP af naar cloudprinters die in Microsoft Entra ID zijn geregistreerd. Je hebt geen lokale printserver of losse drivers meer nodig en gebruikers vinden printers eenvoudig op locatie.

## Belangrijkste onderdelen en parameters

Voor Universal Print moet een Windows 11-client aan een aantal cloudvoorwaarden voldoen.

| Onderdeel | Vereiste op de Windows 11-client | Controle / Locatie |
| --- | --- | --- |
| Apparaatkoppeling | Microsoft Entra joined of Hybrid Entra joined | `dsregcmd /status` (`AzureAdJoined : YES`) |
| Gebruikerslicentie | Geldige Universal Print-licentie (o.a. Microsoft 365 E3/E5, Business Premium) | Microsoft 365-beheercentrum |
| Netwerktoegang | Uitgaand HTTPS (TCP 443) naar `*.print.microsoft.com` | `Test-NetConnection` |
| Printerstuurprogramma | Ingebouwde `Universal Print Class Driver` | `Get-Printer` |
| Uitrolopties | Handmatig via Instellingen of automatisch via Intune-beleid | `ms-settings:printers` |

## Stappenplan en commando's

Controleer eerst of de Windows 11-client correct is gekoppeld aan Microsoft Entra ID en een geldig Primary Refresh Token (PRT) heeft.

```cmd safe
:: Entra ID-koppeling en SSO-status van de client controleren
dsregcmd /status
```

Test daarna of de client de Universal Print-service via HTTPS kan bereiken zonder proxy- of firewallblokkade.

```powershell safe
# Bereikbaarheid van het Universal Print-eindpunt testen op TCP 443
Test-NetConnection -ComputerName print.print.microsoft.com -Port 443 |
    Select-Object ComputerName, RemoteAddress, TcpTestSucceeded
```

Open het scherm **Printers en scanners** op de client om een gedeelde Universal Print-printer toe te voegen: kies **Apparaat toevoegen**, klik op **Werk of school** bij de zoekopties (of zoek op locatienaam) en selecteer de gewenste printer.

```powershell safe
# Instellingen voor Printers en scanners direct openen
Start-Process "ms-settings:printers"
```

Inspecteer vervolgens met PowerShell de geïnstalleerde printers en controleer of de printer gebruikmaakt van het Universal Print-stuurprogramma.

```powershell safe
# Geïnstalleerde printers inclusief driver en poortnaam tonen
Get-Printer | Select-Object Name, DriverName, PortName, PrinterStatus | Format-Table -AutoSize
```

## Voorbeeld

Na het koppelen van een cloudprinter verschijnt deze in `Get-Printer` met de ingebouwde Universal Print-driver en een cloud-poortverwijzing.

```text output
Name                   DriverName                    PortName                                     PrinterStatus
----                   ----------                    --------                                     -------------
Kopieer-2eVerdieping   Universal Print Class Driver  https://print.print.microsoft.com/printers/... Normal
Microsoft Print to PDF Microsoft Print To PDF        PORTPROMPT:                                  Normal
```

Zodra `PrinterStatus` op `Normal` staat, kan de gebruiker direct vanuit Word, Edge of andere applicaties afdrukken zonder VPN-verbinding met het bedrijfsnetwerk.

## Veelvoorkomende fouten

- **Geen printers zichtbaar bij zoeken in Instellingen**: de gebruiker heeft geen Universal Print-licentie toegewezen gekregen of de printershare in het Universal Print-portaal heeft geen machtigingen voor de beveiligingsgroep van de gebruiker.
- **Apparaat is alleen werkplek-geregistreerd in plaats van Entra joined**: bij problemen met single sign-on (`AzureAdPrt : NO`) faalt de authenticatie richting de cloudprintservice; laat de gebruiker opnieuw aanmelden.
- **SSL-inspectie of proxy blokkeert `*.print.microsoft.com`**: als een bedrijfsproxy het TLS-verkeer onderbreekt of certificaatketens vervangt, blijven afdruktaken hangen op "Bezig met verzenden".
- **Verwachten van geavanceerde fabrikantopties zonder Mopria-ondersteuning**: specifieke niet-standaard afwerkingsopties (zoals speciale nietpatronen) werken alleen als de printer of de Universal Print Connector deze via IPP-attributen ondersteunt.

## Controle achteraf

Controleer de wachtrij en het Windows-printlogboek nadat je een testpagina hebt verzonden.

```powershell safe
# Recente fouten of waarschuwingen in het PrintService-logboek controleren
Get-WinEvent -LogName "Microsoft-Windows-PrintService/Operational" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message | Format-Table -Wrap
```

---
id: win-print-ipp-class-driver-modern-printing
title: Windows Protected Print Mode (WPP) en driverloze IPP-printers begrijpen
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe Windows Protected Print Mode (WPP) en de Microsoft IPP Class Driver op Windows 11 derdepartij-printerdrivers overbodig maken en de printstack beveiligen.
kind: concept
platform: Windows 11
difficulty: gemiddeld
tech: [Windows, Windows 11, Beveiliging, PowerShell]
tags: [wpp, windows-protected-print, ipp, mopria, print-spooler, driverloos, beveiliging, printnightmare, class-driver, modern-printing]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-print-universal-print-cloud-printers, windows-printerbeheer-powershell, windows-printer-tcpip-poort-wds-vs-standaardpoort]
status: practice
errorcodes: []
source: Microsoft Learn Windows-printdocumentatie | https://learn.microsoft.com/en-us/windows-hardware/drivers/print/windows-protected-print-mode | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Printerdrivers van externe fabrikanten zijn historisch een grote bron van stabiliteits- en beveiligingsproblemen op Windows, waaronder kwetsbaarheden in de Print Spooler zoals PrintNightmare. Vanaf Windows 11 24H2 introduceert Microsoft **Windows Protected Print Mode (WPP)**. In deze modus gebruikt Windows uitsluitend de moderne, ingebouwde **Microsoft IPP Class Driver** en blokkeert het laden van externe printerdrivers. In dit artikel lees je hoe WPP werkt, wat de impact is en hoe je IPP-printers beheert.

## Belangrijkste onderdelen en parameters

WPP vervangt de klassieke Windows-printarchitectuur door een gestandaardiseerde, driverloze pijplijn gebaseerd op het Internet Printing Protocol (IPP) en de Mopria-standaard.

| Aspect | Klassiek printen (v3/v4 drivers) | Windows Protected Print Mode (WPP) |
| --- | --- | --- |
| Printerdrivers | Fabrikantspecifieke DLL's en installatiepakketten | Uitsluitend ingebouwde `Microsoft IPP Class Driver` |
| Ondersteunde printers | Vrijwel alle oudere en nieuwe modellen | Mopria-gecertificeerde netwerk- en USB-printers (IPP over USB) |
| Print Spooler-rechten | Draait grotendeels met hoge `SYSTEM`-rechten | Draait met verlaagde rechten en strikte isolatie |
| XPS / PDF-renderpad | Verschilt per fabrikantdriver | Gestandaardiseerde XPS- en PDF-verwerking door Windows |
| Bestaande printers bij activatie | Blijven ongewijzigd | Niet-IPP-printers en derde-partij drivers worden verwijderd |

Let op: zodra WPP wordt ingeschakeld, verwijdert Windows automatisch bestaande printerwachtrijen die gebruikmaken van externe drivers (inclusief virtuele pdf-printers van derden). De ingebouwde `Microsoft Print to PDF` blijft wel ondersteund.

## Stappenplan en commando's

Inventariseer eerst welke printers en drivers momenteel op een Windows 11-werkstation aanwezig zijn, zodat je weet welke printers mogelijk niet Mopria/IPP-compatibel zijn.

```powershell safe
# Alle geïnstalleerde printers en hun huidige driver inventariseren
Get-Printer | Select-Object Name, PortName, DriverName, Shared | Format-Table -AutoSize

# Controleren welke externe printerdrivers op het systeem zijn geregistreerd
Get-PrinterDriver | Select-Object Name, MajorVersion, Manufacturer | Sort-Object Name
```

Controleer of een netwerkprinter IPP ondersteunt op poort 631 (IPP) of 443 (IPPS) en voeg de printer indien gewenst rechtstreeks via IPP toe.

```powershell safe
# Testen of een netwerkprinter luistert op IPP-poort 631
Test-NetConnection -ComputerName 192.168.10.50 -Port 631 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

```powershell change admin
# Een Mopria/IPP-netwerkprinter driverloos toevoegen via de IPP-URL
Add-Printer -IppURL "http://192.168.10.50:631/ipp/print"
```

Controleer daarna of WPP via beleid of lokaal op het systeem is ingeschakeld. In Instellingen vind je deze optie onder **Bluetooth en apparaten > Printers en scanners > Windows Protected Print Mode**.

```powershell safe
# Controleren of het groepsbeleid voor Windows Protected Print Mode actief is
$wppPolicy = "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Printers\WPP"
if (Test-Path $wppPolicy) {
    Get-ItemProperty -Path $wppPolicy
} else {
    "Geen WPP-groepsbeleid geconfigureerd op deze client."
}
```

## Voorbeeld

Na het toevoegen van een moderne kantoorprinter via IPP gebruikt Windows automatisch de ingebouwde class driver zonder fabrikantsoftware.

```text output
Name                      PortName                             DriverName
----                      --------                             ----------
HP LaserJet MFP M428fdw   http://192.168.10.50:631/ipp/print   Microsoft IPP Class Driver
Microsoft Print to PDF    PORTPROMPT:                          Microsoft Print To PDF
```

Alle basisinstellingen zoals dubbelzijdig afdrukken, kleurkeuze en papierlade worden automatisch uit de IPP-eigenschappen van de printer opgehaald.

## Veelvoorkomende fouten

- **WPP inschakelen zonder eerst printers te inventariseren**: oudere labelprinters of niet-Mopria-printers verdwijnen direct en kunnen niet meer worden toegevoegd zolang WPP aanstaat.
- **IPP uitgeschakeld op de printer zelf**: sommige oudere kantoorprinters ondersteunen IPP wel, maar hebben het protocol standaard uitstaan in de webinterface van de printer; schakel IPP/IPPS en Mopria daar eerst in.
- **Firewall blokkeert TCP 631 of mDNS (UDP 5353)**: zonder poort 631 werkt de IPP-communicatie niet en zonder mDNS vindt Windows nieuwe netwerkprinters niet automatisch in hetzelfde subnet.
- **WPP verwachten op Windows 11 22H2 of 23H2**: Windows Protected Print Mode is pas beschikbaar vanaf Windows 11 versie 24H2.

## Controle achteraf

Verifieer dat de Print Spooler-service draait en dat alle actieve fysieke printers gebruikmaken van `Microsoft IPP Class Driver` of `Universal Print Class Driver`.

```powershell safe
# Spoolerstatus en drivers van actieve printers controleren
Get-Service -Name Spooler | Select-Object Name, Status, StartType
Get-Printer | Where-Object { $_.DriverName -notlike "*IPP*" -and $_.DriverName -notlike "*Universal Print*" -and $_.Name -ne "Microsoft Print to PDF" }
```

---
id: win-remote-mstsc-shadow-admin-switches
title: Handige mstsc.exe-parameters (/v, /admin, /multimon, /span, /shadow)
category: windows
subcategory: Netwerk op de client
description: Gebruik de belangrijkste command-line parameters van mstsc.exe om RDP-sessies op maat te starten, meerdere schermen te gebruiken en meekijksessies met /shadow op te zetten.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, RDP, CMD, PowerShell]
tags: [mstsc, rdp, remote-desktop, shadow, multimon, admin-sessie, qwinsta, cli, werkplekbeheer, ondersteuning]
wp: [B1-K1-W3, P2-K1-W2]
related: [remote-desktop-inschakelen-gebruiken, windows-rdp-verbinding-opslaan-rdp-bestand-instellingen, win-remote-openssh-server-windows-client]
status: practice
errorcodes: []
source: Microsoft Learn Remote Desktop-documentatie | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/mstsc | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De standaard grafische RDP-client (`mstsc.exe`) biedt veel meer mogelijkheden via de opdrachtregel dan in het startscherm zichtbaar zijn. Beheerders kunnen direct verbinden met een specifieke poort, een sessie over meerdere monitoren verdelen of met `/shadow` live meekijken en meebedienen op een actieve gebruikerssessie (zoals op een RDS-host of Windows-client met RDP-sessie).

## Belangrijkste onderdelen en parameters

Hieronder staan de meest gebruikte schakelaars voor dagelijks werkplek- en serverbeheer.

| Parameter | Functie | Praktisch scenario |
| --- | --- | --- |
| `/v:<host[:poort]>` | Specificeert de doelcomputer en optioneel een afwijkende TCP-poort | Snel verbinden zonder dialoogvenster, bijv. `/v:pc-04:3390` |
| `/admin` | Verbindt in beheermodus (zonder RDS-licentieverbinding) | Beheer op een Windows Server wanneer normale sessies vol zitten |
| `/multimon` | Gebruikt alle lokale monitoren als aparte schermen in de RDP-sessie | Werken op twee schermen met apart maximaliseren per scherm |
| `/span` | Rekt één groot RDP-bureaublad uit over meerdere monitoren | Oude clients of situaties waar `/multimon` niet wordt ondersteund |
| `/f` | Start de sessie direct in volledig scherm | Snel opstarten vanuit een script of snelkoppeling |
| `/w:<px> /h:<px>` | Stelt een vaste vensterbreedte en -hoogte in | Overzichtelijk beheervenster, bijv. `/w:1600 /h:900` |
| `/shadow:<id>` | Kijkt mee met een actieve sessie op de doelhost | Helpdeskondersteuning op een RDS- of AVD-sessie |
| `/control` | Geeft muis- en toetsenbordbesturing tijdens `/shadow` | Alleen in combinatie met `/shadow:<id>` |
| `/noConsentPrompt` | Slaat de toestemmingsvraag aan de gebruiker over (indien beleid dit toestaat) | Alleen gebruiken bij expliciet toegestaan beheerbeleid |

## Stappenplan en commando's

Start een standaard beheersessie of een sessie met meerdere schermen rechtstreeks vanuit CMD of PowerShell.

```cmd safe
:: Verbinden met meerdere monitoren op volledige schermgrootte
mstsc.exe /v:ws-fin-01.bedrijf.local /multimon

:: Beheersessie openen met een vaste vensterresolutie
mstsc.exe /v:srv-app-02.bedrijf.local /admin /w:1440 /h:900
```

Om mee te kijken met een gebruiker via `/shadow`, vraag je eerst het sessie-ID op de doelcomputer op met `qwinsta` (ook bekend als `query session`).

```cmd safe
:: Actieve sessies en hun ID op de doelcomputer opvragen
qwinsta /server:rds-host-01.bedrijf.local
```

Start daarna de shadow-sessie met het gevonden sessie-ID (bijvoorbeeld ID `4`) en vraag om besturing met `/control`.

```cmd admin
:: Meekijken en meebedienen met sessie-ID 4 (gebruiker krijgt toestemmingsmelding)
mstsc.exe /v:rds-host-01.bedrijf.local /shadow:4 /control
```

## Voorbeeld

Hieronder zie je de uitvoer van `qwinsta` op een sessiehost voordat je `/shadow` start.

```text output
 SESSIONNAME       USERNAME                 ID  STATE   TYPE        DEVICE
 services                                    0  Disc
 console                                     1  Conn
 rdp-tcp#12        j.bakker                  4  Active  rdpwd
 rdp-tcp#18        m.devries                 7  Active  rdpwd
```

Met het ID `4` weet je zeker dat `mstsc.exe /v:rds-host-01.bedrijf.local /shadow:4 /control` direct koppelt aan de actieve sessie van `j.bakker`.

## Veelvoorkomende fouten

- **`/multimon` en `/span` door elkaar halen**: bij `/span` gedraagt de RDP-sessie zich als één breed scherm waardoor vensters over de middenrand van twee monitoren heen maximaliseren; gebruik vrijwel altijd `/multimon`.
- **Geen rechten of firewallblokkade bij `/shadow`**: shadowing gebruikt naast RDP ook RPC/SMB (TCP 445 en dynamische RPC-poorten); op het doel moet de firewallregel voor *Bestands- en printerdeling* en *Extern bureaublad - Schaduw* actief zijn.
- **Shadowing geweigerd door Groepsbeleid**: als het beleid *Regels instellen voor extern beheer van Extern bureaublad-services-gebruikerssessies* op Uitgeschakeld staat, faalt `/shadow` met een toegangsweigering.
- **Vergeten van `/v:` bij `/shadow`**: zonder `/v:<host>` probeert `mstsc.exe` lokaal op je eigen pc te shadowen, wat een foutmelding oplevert.

## Controle achteraf

Controleer op de beheerwerkplek of de RDP-verbinding op poort 3389 bereikbaar is en of `mstsc.exe` actief draait.

```powershell safe
# Bereikbaarheid van RDP op de doelhost testen
Test-NetConnection -ComputerName rds-host-01.bedrijf.local -Port 3389 |
    Select-Object ComputerName, RemotePort, TcpTestSucceeded
```

---
id: win-remote-openssh-server-windows-client
title: OpenSSH Server inrichten op een Windows 11-beheerwerkstation
category: windows
subcategory: Netwerk op de client
description: Installeer, configureer en beveilig de ingebouwde Windows OpenSSH Server op een Windows 11-client voor tijdelijk of permanent extern beheer via SSH.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Windows, Windows 11, OpenSSH, PowerShell]
tags: [openssh, sshd, ssh-server, remote-beheer, windows-capability, firewall, powershell, authorized-keys, werkstation, beveiliging]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-remote-winrm-trustedhosts-werkgroep, win-remote-mstsc-shadow-admin-switches, remote-desktop-inschakelen-gebruiken]
status: practice
errorcodes: []
source: Microsoft Learn OpenSSH voor Windows-documentatie | https://learn.microsoft.com/en-us/windows-server/administration/openssh/openssh_install_firstuse | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Waar RDP een volledige grafische sessie opzet, biedt **OpenSSH Server** een lichte, versleutelde command-line verbinding over TCP-poort 22. Windows 11 heeft OpenSSH Server als optioneel onderdeel ingebouwd. Je kunt de service permanent aanzetten op een vast beheerwerkstation of tijdelijk starten op een client voor troubleshooting, bestandsverplaatsing via `scp`/`sftp` of PowerShell over SSH.

## Belangrijkste onderdelen en parameters

OpenSSH Server op Windows gebruikt vaste paden en services die afwijken van Linux.

| Onderdeel | Locatie / Naam op Windows 11 | Functie |
| --- | --- | --- |
| Windows Feature | `OpenSSH.Server~~~~0.0.1.0` | Optioneel onderdeel dat `sshd.exe` installeert |
| Windows-service | `sshd` | De SSH-serverdienst (`Manual` voor tijdelijk, `Automatic` voor permanent) |
| Configuratiebestand | `C:\ProgramData\ssh\sshd_config` | Instellingen voor authenticatie, poorten en gebruikersbeperkingen |
| Firewallregel | `OpenSSH-Server-In-TCP` | Staat inkomend verkeer op TCP-poort 22 toe |
| Admin-sleutels | `C:\ProgramData\ssh\administrators_authorized_keys` | Verplicht bestand voor SSH-key login van lokale Administrators |
| Standaard shell | `HKLM:\SOFTWARE\OpenSSH` -> `DefaultShell` | Bepaalt of een SSH-sessie in `cmd.exe` of PowerShell opent |

## Stappenplan en commando's

Controleer eerst of OpenSSH Server al is geïnstalleerd en installeer het optionele onderdeel vanuit een PowerShell-sessie als administrator.

```powershell safe
# Beschikbaarheid en status van OpenSSH Server controleren
Get-WindowsCapability -Online | Where-Object Name -like 'OpenSSH.Server*'
```

```powershell change admin
# OpenSSH Server installeren op Windows 11
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0

# Service starten (kies 'Manual' voor tijdelijk beheer of 'Automatic' voor permanent)
Start-Service sshd
Set-Service -Name sshd -StartupType Manual
```

Controleer of de firewallregel actief is en stel PowerShell in als standaard shell voor inkomende SSH-sessies.

```powershell change admin
# Controleren of de firewallregel voor TCP 22 aanwezig en ingeschakeld is
Get-NetFirewallRule -Name *OpenSSH-Server* | Select-Object Name, DisplayName, Enabled, Action

# Windows PowerShell instellen als standaard SSH-shell
New-ItemProperty -Path "HKLM:\SOFTWARE\OpenSSH" -Name DefaultShell `
    -Value "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe" -PropertyType String -Force
```

Wil je de SSH-server na een tijdelijke beheersessie weer uitzetten, stop dan de service en schakel desgewenst de firewallregel uit.

```powershell change admin
# Tijdelijke OpenSSH Server netjes stoppen na onderhoud
Stop-Service sshd
```

## Voorbeeld

Na installatie en starten van de service zie je de actieve status en de firewallregel voor TCP-poort 22.

```text output
Name  Status  StartType
----  ------  ---------
sshd  Running Manual

Name                  DisplayName                        Enabled Action
----                  -----------                        ------- ------
OpenSSH-Server-In-TCP OpenSSH SSH Server (sshd)             True Allow
```

Vanaf een ander werkstation verbind je nu met `ssh gebruikersnaam@192.168.10.25`, waarna direct een PowerShell-prompt opent.

## Veelvoorkomende fouten

- **SSH-key login werkt niet voor een beheeraccount**: voor gebruikers die lid zijn van de lokale groep `Administrators` leest Windows OpenSSH niet `~/.ssh/authorized_keys`, maar `C:\ProgramData\ssh\administrators_authorized_keys` (met strikte ACL voor alleen `SYSTEM` en `Administrators`).
- **Verkeerd gebruikersformaat bij Entra ID of domeinaccounts**: gebruik bij domeinaccounts `domein\gebruiker@host` of `gebruiker@domein.local@host`, en test lokaal met een lokaal account als authenticatie faalt.
- **`Add-WindowsCapability` faalt met fout `0x800f0954` in een WSUS-omgeving**: Windows probeert de feature via WSUS te halen; pas tijdelijk het beleid voor *Optional component installation* aan of gebruik Windows Update.
- **OpenSSH permanent op `Automatic` laten staan op een gebruikerslaptop**: beperk `sshd` tot beheerwerkstations of zet `StartupType` op `Manual` en beperk de firewallregel tot het beheer-VLAN.

## Controle achteraf

Controleer of `sshd` daadwerkelijk luistert op TCP-poort 22 en test een lokale verbinding.

```powershell safe
# Controleren of sshd luistert op poort 22
Get-NetTCPConnection -LocalPort 22 -State Listen |
    Select-Object LocalAddress, LocalPort, OwningProcess

# Dienststatus verifiëren
Get-Service sshd | Select-Object Name, Status, StartType
```

---
id: win-remote-winrm-trustedhosts-werkgroep
title: PowerShell Remoting in een werkgroep configureren met TrustedHosts
category: windows
subcategory: PowerShell op de client
description: Configureer WinRM, netwerkprofiel en TrustedHosts op niet-domein Windows 10/11-clients om veilig PowerShell Remoting te gebruiken in een werkgroep.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, WinRM]
tags: [winrm, powershell-remoting, trustedhosts, werkgroep, enter-pssession, firewallprofiel, enable-psremoting, wsman, netwerkprofiel, clientbeheer]
wp: [B1-K1-W1, P2-K2-W1]
related: [win-remote-openssh-server-windows-client, win-remote-mstsc-shadow-admin-switches, remote-desktop-inschakelen-gebruiken]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Remoting-documentatie | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_troubleshooting | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Active Directory-domein werkt PowerShell Remoting (WinRM) direct via Kerberos-authenticatie. Op losse Windows-clients in een **werkgroep** (niet-domein) ontbreekt Kerberos en weigert WinRM standaard de verbinding. Om toch PowerShell-opdrachten op afstand uit te voeren, moet je het netwerkprofiel correct instellen, WinRM activeren en expliciet de toegestane doelcomputers opnemen in `TrustedHosts`.

## Belangrijkste onderdelen en parameters

PowerShell Remoting in een werkgroep vereist configuratie op zowel de doelclient (serverkant) als de beheerwerkplek (clientkant).

| Onderdeel | Waar instellen | Functie |
| --- | --- | --- |
| `NetworkCategory` (`Private`) | Doelclient | `Enable-PSRemoting` opent de WinRM-firewallregel standaard alleen op `Private` of `Domain` |
| `Enable-PSRemoting -Force` | Doelclient | Start `WinRM`-service, maakt HTTP-listener (TCP 5985) en opent firewall |
| `WSMan:\localhost\Client\TrustedHosts` | Beheerwerkplek | Lijst met hostnamen of IP-adressen waarmee NTLM-authenticatie is toegestaan |
| `LocalAccountTokenFilterPolicy` | Doelclient (optioneel bij lokale admin) | Registerwaarde `1` zodat lokale beheerders via netwerk een volledig admin-token krijgen |
| `Enter-PSSession` / `Invoke-Command` | Beheerwerkplek | Opent een interactieve sessie of voert een scriptblok op afstand uit |

## Stappenplan en commando's

Controleer op de **doelclient** eerst het netwerkprofiel. Staat dit op `Public`, wijzig het dan naar `Private` voordat je WinRM inschakelt.

```powershell safe
# Huidig netwerkprofiel op de doelclient controleren
Get-NetConnectionProfile | Select-Object Name, InterfaceAlias, NetworkCategory
```

```powershell change admin
# Netwerkprofiel naar Private zetten en PowerShell Remoting activeren op de doelclient
Set-NetConnectionProfile -InterfaceAlias "Ethernet" -NetworkCategory Private
Enable-PSRemoting -Force
```

Voeg daarna op de **beheerwerkplek** het specifieke IP-adres of de hostnaam van de doelclient toe aan `TrustedHosts`. Vermijd een losse wildcard (`*`) op gedeelde netwerken.

```powershell change admin
# Huidige TrustedHosts uitlezen en één specifieke host toevoegen op de beheerwerkplek
$huidig = (Get-Item WSMan:\localhost\Client\TrustedHosts).Value
$nieuw = if ([string]::IsNullOrWhiteSpace($huidig)) { "192.168.10.42" } else { "$huidig,192.168.10.42" }
Set-Item -Path WSMan:\localhost\Client\TrustedHosts -Value $nieuw -Force
```

Test de WinRM-verbinding vanaf de beheerwerkplek en start een sessie met expliciete aanmeldgegevens (`-Credential`).

```powershell safe
# WinRM-bereikbaarheid testen en een opdracht op afstand uitvoeren
Test-WSMan -ComputerName 192.168.10.42

$cred = Get-Credential
Invoke-Command -ComputerName 192.168.10.42 -Credential $cred -ScriptBlock {
    hostname
    (Get-CimInstance Win32_OperatingSystem).Caption
}
```

## Voorbeeld

Wanneer `Test-WSMan` slaagt en `Invoke-Command` uitvoert, krijg je direct antwoord van de doelclient.

```text output
wsmid           : http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd
ProtocolVersion : http://schemas.dmtf.org/wbem/wsman/wsman/1/wsman.xsd
ProductVendor   : Microsoft Corporation
ProductVersion  : OS: 0.0.0 SP: 0.0 Stack: 3.0

WS-LAB-02
Microsoft Windows 11 Pro
```

De verbinding over TCP-poort 5985 werkt nu en je kunt beheertaken op de werkgroepclient uitvoeren.

## Veelvoorkomende fouten

- **`Enable-PSRemoting` faalt op een Openbaar netwerk**: Windows blokkeert de firewallregel op een `Public`-profiel; zet de interface eerst op `Private` in plaats van blind `-SkipNetworkProfileCheck` te gebruiken op onveilige wifi.
- **Toegang geweigerd met een lokaal administratoraccount**: Windows UAC filtert standaard het beheerderstoken voor lokale accounts (behalve de ingebouwde Administrator) bij netwerkaanmeldingen. Voor lab- of beheeromgevingen moet `LocalAccountTokenFilterPolicy` (`DWORD = 1`) onder `HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System` staan.
- **Bestaande `TrustedHosts` overschrijven**: `Set-Item` vervangt de hele lijst; lees eerst de bestaande waarde uit of gebruik `-Concatenate` als je meerdere hosts beheert.
- **Geen `-Credential` opgeven in een werkgroep**: zonder expliciete credentials probeert PowerShell je huidige sessie zonder domeinvertrouwen te gebruiken, wat direct tot een authenticatiefout leidt.

## Controle achteraf

Controleer op de beheerwerkplek de geconfigureerde `TrustedHosts` en op de doelclient de status van de `WinRM`-service en listener.

```powershell safe
# TrustedHosts-lijst op de beheerwerkplek verifiëren
Get-Item WSMan:\localhost\Client\TrustedHosts | Select-Object Name, Value

# Op de doelclient: WinRM-service en actieve listeners controleren
Get-Service WinRM | Select-Object Name, Status, StartType
Get-ChildItem WSMan:\localhost\Listener | Select-Object Name, Keys
```

---
id: win-app-winget-pin-source-settings
title: App-versies vastzetten met winget pin en bronnen beheren
category: windows
subcategory: Windows 11 Beheer
description: Zet specifieke applicatieversies vast met winget pin, beheer pakketbronnen met winget source en pas het standaardgedrag aan via winget settings.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, WinGet, PowerShell]
tags: [winget, winget-pin, winget-source, winget-settings, pakketbeheer, versiebeheer, updates, cli, softwarebeheer, json]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-winget-apps-veilig-beheren, windows-client-winget-upgrade-all-updates-beheren, win-app-msstore-winget-offline-bundle]
status: practice
errorcodes: []
source: Microsoft Learn WinGet-documentatie | https://learn.microsoft.com/en-us/windows/package-manager/winget/pin | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je werkplekken bijwerkt met `winget upgrade --all`, wil je soms voorkomen dat een bedrijfskritische applicatie (zoals een specifieke Python-, Java- of VPN-clientversie) automatisch naar een nieuwe hoofdversie springt. Met `winget pin` zet je pakketten gericht vast. Daarnaast kun je met `winget source` en `winget settings` precies bepalen welke repositories WinGet gebruikt en hoe installaties verlopen.

## Belangrijkste onderdelen en parameters

WinGet ondersteunt drie soorten pins met elk een eigen niveau van bescherming tijdens updates.

| Commando / Optie | Type / Functie | Gedrag bij `winget upgrade` |
| --- | --- | --- |
| `winget pin add --id <id>` | Pinning (standaard) | Slaat de app over bij `winget upgrade --all`, maar staat expliciete `winget upgrade --id <id>` nog wel toe |
| `winget pin add --id <id> --blocking` | Blocking pin | Blokkeert zowel `--all` als een handmatige `winget upgrade --id <id>` totdat de pin wordt verwijderd |
| `winget pin add --id <id> --version 3.12.*` | Gating pin | Staat minor/patch-updates binnen `3.12.x` toe, maar blokkeert sprong naar `3.13` |
| `winget pin list` | Overzicht | Toont alle vastgezette pakketten en het pintype |
| `winget pin remove --id <id>` | Verwijderen | Heft de pin voor één pakket op |
| `winget source list` / `update` | Bronbeheer | Toont actieve pakketbronnen (`winget`, `msstore`, eigen bron) en ververst de index |
| `winget settings` | Configuratie | Opent `settings.json` voor standaardinstellingen zoals voortgangsbalk en lokale manifesten |

## Stappenplan en commando's

Zet eerst een specifieke applicatie vast met een standaard pin of een gating pin op versie, en controleer daarna het overzicht.

```powershell change
# Een applicatie uitsluiten van 'winget upgrade --all'
winget pin add --id Mozilla.Firefox

# Alleen updates binnen een specifieke hoofdversie toestaan (gating pin)
winget pin add --id Python.Python.3.12 --version "3.12.*"

# Een kritieke tool volledig blokkeren tegen elke upgrade
winget pin add --id PuTTY.PuTTY --blocking
```

Bekijk de actieve pins en controleer de geconfigureerde WinGet-bronnen.

```powershell safe
# Alle vastgezette pakketten tonen
winget pin list

# Actieve WinGet-bronnen en hun URL tonen
winget source list
```

Werk de lokale bronindex bij of verwijder een pin zodra een nieuwe versie is goedgekeurd.

```powershell change
# Bronindex vernieuwen
winget source update

# Pin voor één pakket weer opheffen
winget pin remove --id Mozilla.Firefox
```

Voor aangepast standaardgedrag (zoals het toestaan van lokale manifesten of een strakke voortgangsbalk) open je het instellingenbestand met `winget settings`.

```powershell safe
# Huidige WinGet-instellingen en systeeminfo tonen
winget --info
```

## Voorbeeld

Hieronder zie je de uitvoer van `winget pin list` met een combinatie van een standaard pin, een gating pin en een blocking pin.

```text output
Name            Id                Version Source Pin type Pinned version
------------------------------------------------------------------------
Mozilla Firefox Mozilla.Firefox   128.0   winget Pin
Python 3.12     Python.Python.3.12 3.12.4 winget Gating   3.12.*
PuTTY           PuTTY.PuTTY       0.81    winget Blocking
```

Wanneer je nu `winget upgrade --all` uitvoert, meldt WinGet onderaan dat er gepinde pakketten zijn overgeslagen en blijft `PuTTY` volledig beschermd tegen per ongeluk updaten.

## Veelvoorkomende fouten

- **Gebruik van `--version` zonder wildcard bij gating**: als je `--version 3.12.4` opgeeft zonder `*`, wordt alleen exact die versie toegestaan; gebruik `3.12.*` als beveiligingspatches binnen `3.12` wel mogen binnenkomen.
- **Pin werkt niet omdat het pakket uit een andere bron komt**: als een app niet aan een WinGet-bron is gekoppeld (`Source` is leeg), kan `winget pin` het pakket niet matchen zonder `--installed` of correcte pakket-ID.
- **Verouderde WinGet-versie zonder `pin`-subcommando**: `winget pin` vereist WinGet 1.5 of nieuwer; werk zo nodig de *App-installatieprogramma*-app bij via de Microsoft Store.
- **Ongeldige JSON in `settings.json`**: een vergeten komma of aanhalingsteken in `winget settings` zorgt ervoor dat WinGet waarschuwingen geeft en terugvalt op standaardinstellingen.

## Controle achteraf

Voer een droge controle uit met `winget upgrade` (zonder `--all`) om te verifiëren dat gepinde pakketten als vastgezet worden herkend en niet meer in de standaard updatelijst verschijnen.

```powershell safe
# Controleren welke updates nog openstaan en welke gepind zijn
winget upgrade --include-pinned
```

---
id: win-app-msstore-winget-offline-bundle
title: Store-apps en MSIX-pakketten offline downloaden en installeren
category: windows
subcategory: Apparaatbeheer en Intune
description: Download Microsoft Store-apps en MSIX-pakketten inclusief afhankelijkheden met winget download en installeer ze offline op beheerde Windows 11-clients.
kind: procedure
platform: Windows 11
difficulty: gevorderd
tech: [Windows, Windows 11, WinGet, PowerShell, MSIX]
tags: [msstore, msix, appx, winget-download, offline-installatie, add-appxpackage, add-appxprovisionedpackage, intune, software-distributie, dependencies]
wp: [B1-K1-W1, P2-K1-W2]
related: [win-app-winget-pin-source-settings, windows-winget-apps-veilig-beheren, windows-client-winget-upgrade-all-updates-beheren]
status: practice
errorcodes: []
source: Microsoft Learn WinGet- en MSIX-documentatie | https://learn.microsoft.com/en-us/windows/package-manager/winget/download | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op streng afgeschermde Windows 11-clients is de Microsoft Store vaak geblokkeerd of is er geen directe internettoegang tijdens het inrichten. Toch heb je moderne Store-apps (zoals Windows Terminal, Calc of bedrijfs-MSIX-pakketten) nodig. Met `winget download` haal je op een verbonden beheerwerkplek het MSIX-pakket, het offline licentiebestand en de vereiste afhankelijkheden binnen, waarna je ze met PowerShell offline installeert voor één gebruiker of voor het hele systeem.

## Belangrijkste onderdelen en parameters

Het verschil tussen installeren per gebruiker en provisionen voor alle gebruikers is cruciaal bij het voorbereiden van zakelijke werkplekken.

| Cmdlet / Commando | Bereik | Belangrijkste parameters |
| --- | --- | --- |
| `winget download` | Downloaden op beheerwerkplek | `--id <id>`, `--source msstore`, `--download-directory <pad>`, `--architecture x64` |
| `Add-AppxPackage` | Alleen huidige ingelogde gebruiker | `-Path <msix>`, `-DependencyPath <afhankelijkheden>` |
| `Add-AppxProvisionedPackage` | Alle bestaande en nieuwe gebruikers (systeembreed) | `-Online`, `-PackagePath <msix>`, `-DependencyPackagePath`, `-LicensePath` of `-SkipLicense` |
| `Get-AppxPackage` | Controle huidige gebruiker | `-Name *<appnaam>*` |
| `Get-AppxProvisionedPackage` | Controle systeembrede provisioning | `-Online` |

## Stappenplan en commando's

Download op een beheerwerkplek met internettoegang eerst de gewenste Store-app inclusief afhankelijkheden naar een aparte map (bijvoorbeeld `C:\OfflineApps\Terminal`).

```powershell change
# Store-app (Windows Terminal) inclusief afhankelijkheden en licentiebestand offline downloaden
New-Item -Path "C:\OfflineApps\Terminal" -ItemType Directory -Force | Out-Null
winget download --id 9N0DX20HK701 --source msstore --architecture x64 --download-directory "C:\OfflineApps\Terminal"
```

Bekijk daarna de gedownloade bestanden in de doelmap. Je vindt doorgaans het hoofdpakket (`.msixbundle`), een XML-licentiebestand en een submap `Dependencies` met bijvoorbeeld `VCLibs` of `UI.Xaml`.

```powershell safe
# Gedownloade MSIX-bestanden, licentiebestand en afhankelijkheden inspecteren
Get-ChildItem -Path "C:\OfflineApps\Terminal" -Recurse | Select-Object FullName, Length
```

Kopieer de map `C:\OfflineApps\Terminal` naar de offline Windows 11-client en installeer het pakket systeembreed met `Add-AppxProvisionedPackage` (aanbevolen voor beheerde werkplekken).

```powershell change admin
# Pakket, licentie en x64-afhankelijkheden verzamelen en offline provisionen voor alle gebruikers
$map = "C:\OfflineApps\Terminal"
$hoofdPakket = (Get-ChildItem -Path $map -Filter "*.msixbundle" | Select-Object -First 1).FullName
$licentie    = (Get-ChildItem -Path $map -Filter "*.xml" | Select-Object -First 1).FullName
$deps        = (Get-ChildItem -Path "$map\Dependencies" -Include "*.appx","*.msix" -Recurse |
                Where-Object { $_.Name -like "*x64*" }).FullName

Add-AppxProvisionedPackage -Online `
    -PackagePath $hoofdPakket `
    -DependencyPackagePath $deps `
    -LicensePath $licentie
```

Wil je een los MSIX-pakket zonder Store-licentie alleen voor het huidige gebruikersprofiel installeren, gebruik dan `Add-AppxPackage`.

```powershell change
# Offline MSIX-pakket installeren voor alleen de huidige gebruiker
Add-AppxPackage -Path "C:\OfflineApps\BedrijfsApp.msix"
```

## Voorbeeld

Na het succesvol uitvoeren van `Add-AppxProvisionedPackage` geeft PowerShell een samenvatting van het bijgewerkte Windows-image terug.

```text output
Path          :
Online        : True
RestartNeeded : False
```

Elke nieuwe gebruiker die zich op deze Windows 11-client aanmeldt, krijgt de applicatie automatisch beschikbaar zonder verbinding met de Microsoft Store.

## Veelvoorkomende fouten

- **Ontbrekende afhankelijkheden (`0x80073CF3`)**: MSIX-apps vereisen vaak specifieke versies van `Microsoft.VCLibs` of `Microsoft.WindowsAppRuntime`; geef altijd `-DependencyPackagePath` (of `-DependencyPath`) mee.
- **Verkeerde architectuur meegeven in `$deps`**: als de map `Dependencies` zowel `arm64`, `x86` als `x64` bevat, kan het meegeven van alle bestanden fouten veroorzaken; filter op `x64` voor standaard 64-bits werkstations.
- **Geen geldig licentiebestand bij Store-apps**: voor Store-apps via `Add-AppxProvisionedPackage` is het XML-licentiebestand vereist; gebruik `-SkipLicense` alleen voor eigen ondertekende LOB-pakketten zonder Store-licentie.
- **Niet-vertrouwd certificaat bij eigen MSIX-pakketten**: een zelfgebouwde bedrijfs-MSIX faalt met fout `0x800B0109` als het code-signing certificaat niet in `Cert:\LocalMachine\TrustedPeople` of `Root` staat.

## Controle achteraf

Controleer op de offline client of het pakket zowel systeembreed is geprovisioned als beschikbaar is in het gebruikersprofiel.

```powershell safe
# Controleren of het pakket systeembreed is geprovisioned
Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*WindowsTerminal*" |
    Select-Object DisplayName, Version, PackageName

# Controleren of het pakket voor de huidige gebruiker is geregistreerd
Get-AppxPackage -Name "*WindowsTerminal*" | Select-Object Name, Version, Status
```
