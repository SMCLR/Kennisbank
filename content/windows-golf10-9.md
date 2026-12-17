---
id: win-reg-hklm-hkcu-hku-structuur-uitleg
title: Opbouw van het Windows-register: HKLM, HKCU, HKU, HKCR en HKCC
category: windows
subcategory: Register en Beleid
description: Begrijp de vijf hoofdstructuren (hives) van het Windows-register, waar de onderliggende bestanden op schijf staan en wanneer ze tijdens het opstarten laden.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Register, PowerShell, CMD]
tags: [register, hklm, hkcu, hku, hkcr, hkcc, hives, ntuser.dat, hivelist, windows-beheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-register-reg-commando, register-veilig-wijzigen-powershell-backup, win-reg-ntuser-dat-default-profile]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het Windows-register is de centrale hiërarchische database waarin het besturingssysteem, stuurprogramma's, services en applicaties hun configuratie opslaan. Voor effectief werkplekbeheer en troubleshooting moet je weten welke hoofdsleutel (root key) voor de hele machine geldt, welke alleen voor de aangemelde gebruiker werkt en welke sleutels slechts virtuele verwijzingen zijn. Zo voorkom je dat je instellingen op de verkeerde plek wijzigt of na herstart kwijtraakt.

## De vijf hoofdstructuren en onderliggende bestanden

Van de vijf root keys zijn feitelijk alleen `HKLM` en `HKU` zelfstandige opslagstructuren met eigen hive-bestanden op schijf. De overige drie zijn koppelingen of samengevoegde weergaven.

| Root key | Afkorting | Bereik en werking | Onderliggend bestand of verwijzing |
| --- | --- | --- | --- |
| `HKEY_LOCAL_MACHINE` | `HKLM` | Machinebrede instellingen voor hardware, OS en alle gebruikers | `C:\Windows\System32\Config\` (`SYSTEM`, `SOFTWARE`, `SAM`, `SECURITY`) |
| `HKEY_USERS` | `HKU` | Alle geladen gebruikersprofielen (op basis van SID) en `.DEFAULT` | `C:\Users\<gebruiker>\NTUSER.DAT` en `Config\DEFAULT` |
| `HKEY_CURRENT_USER` | `HKCU` | Instellingen van de momenteel aangemelde gebruiker | Koppeling naar `HKU\<SID van huidige gebruiker>` |
| `HKEY_CLASSES_ROOT` | `HKCR` | Bestandskoppelingen, extensies en COM-registraties | Samengevoegde weergave van `HKLM\SOFTWARE\Classes` en `HKCU\Software\Classes` |
| `HKEY_CURRENT_CONFIG` | `HKCC` | Actuele hardwareconfiguratie tijdens deze opstartsessie | Koppeling naar `HKLM\SYSTEM\CurrentControlSet\Hardware Profiles\Current` |

Tijdens het opstarten laadt de Windows-kernel eerst `HKLM\SYSTEM` om stuurprogramma's en services te initialiseren en bouwt daarna de vluchtige sleutel `HKLM\HARDWARE` in het geheugen op. Vervolgens worden `SOFTWARE`, `SAM` en `SECURITY` geladen. Zodra een gebruiker zich aanmeldt, laadt de User Profile Service diens `NTUSER.DAT` en `UsrClass.dat` onder `HKU\<SID>` en koppelt `HKCU` daaraan.

## Stappenplan en commando's

Controleer met `reg query` welke registerhives op dit moment actief zijn geladen en naar welk fysiek bestand op schijf elke hive verwijst.

```cmd safe
reg query HKLM\SYSTEM\CurrentControlSet\Control\hivelist
```

In PowerShell zijn `HKLM:` en `HKCU:` standaard als PSDrive beschikbaar. Met `Get-PSDrive` controleer je welke registerstations actief zijn en koppel je indien nodig tijdelijk `HKU:` aan.

```powershell safe
# Beschikbare register-drives tonen
Get-PSDrive -PSProvider Registry

# Huidige gebruikers-SID opvragen om de koppeling tussen HKCU en HKU te zien
([System.Security.Principal.WindowsIdentity]::GetCurrent()).User.Value
```

Wil je vanuit PowerShell rechtstreeks in `HKEY_USERS` lezen, maak dan een tijdelijke PSDrive aan voor de huidige sessie.

```powershell safe
New-PSDrive -Name HKU -PSProvider Registry -Root HKEY_USERS | Out-Null
Get-ChildItem -Path HKU:\ | Select-Object -ExpandProperty PSChildName
```

## Voorbeeld

Onderstaande uitvoer van `reg query` toont een fragment van de actieve `hivelist` op een Windows 11-werkstation.

```text output
HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Control\hivelist
    \REGISTRY\MACHINE\HARDWARE    REG_SZ
    \REGISTRY\MACHINE\SYSTEM      REG_SZ    \Device\HarddiskVolume3\Windows\System32\Config\SYSTEM
    \REGISTRY\MACHINE\SOFTWARE    REG_SZ    \Device\HarddiskVolume3\Windows\System32\Config\SOFTWARE
    \REGISTRY\MACHINE\SAM         REG_SZ    \Device\HarddiskVolume3\Windows\System32\Config\SAM
    \REGISTRY\MACHINE\SECURITY    REG_SZ    \Device\HarddiskVolume3\Windows\System32\Config\SECURITY
    \REGISTRY\USER\.DEFAULT       REG_SZ    \Device\HarddiskVolume3\Windows\System32\Config\DEFAULT
    \REGISTRY\USER\S-1-5-21-2948102211-1182940012-774102918-1001    REG_SZ    \Device\HarddiskVolume3\Users\j.bakker\NTUSER.DAT
```

Je ziet hier direct dat `\REGISTRY\MACHINE\HARDWARE` geen bestandspad heeft omdat deze hive volledig in RAM wordt opgebouwd, en dat de ingelogde gebruiker gekoppeld is aan `NTUSER.DAT`.

## Veelvoorkomende fouten

- **Verwarring over `HKU\.DEFAULT`**: deze sleutel is niet het sjabloon voor nieuwe gebruikers, maar het profiel van het `SYSTEM`-account (zoals het aanmeldscherm). Voor nieuwe gebruikers moet je `C:\Users\Default\NTUSER.DAT` aanpassen.
- **Rechtstreeks schrijven in `HKCR`**: wijzigingen in `HKCR` kunnen onbedoeld in `HKLM` terechtkomen. Pas bestandskoppelingen liever gericht aan in `HKCU\Software\Classes` (per gebruiker) of `HKLM\SOFTWARE\Classes` (voor de hele pc).
- **HKCU wijzigen vanuit een SYSTEM-script**: wanneer je een script via Intune of een geplande taak als `NT AUTHORITY\SYSTEM` uitvoert, verwijst `HKCU` naar het systeemprofiel en niet naar de aangemelde gebruiker.

## Controle achteraf

Verifieer dat een gebruikersinstelling in `HKCU` inderdaad overeenkomt met dezelfde waarde onder `HKU\<SID>` van de huidige gebruiker.

```powershell safe
$sid = ([System.Security.Principal.WindowsIdentity]::GetCurrent()).User.Value
Get-ItemPropertyValue -Path "HKCU:\Environment" -Name "TEMP"
Get-ItemPropertyValue -Path "Registry::HKEY_USERS\$sid\Environment" -Name "TEMP"
```
---
id: win-reg-reg-export-import-compare
title: Registersleutels back-uppen, vergelijken en uitrollen met reg.exe
category: windows
subcategory: Register en Beleid
description: Gebruik reg export, reg import, reg query en reg compare om registersleutels veilig te back-uppen, verschillen tussen clients te analyseren en instellingen uit te rollen.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, PowerShell, Register]
tags: [reg-export, reg-import, reg-query, reg-compare, register-backup, reg-bestand, uitrol, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-register-reg-commando, register-veilig-wijzigen-powershell-backup, win-reg-hklm-hkcu-hku-structuur-uitleg]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je registersleutels aanpast of een werkende configuratie van een referentie-pc naar andere werkstations overzet, wil je een exacte back-up maken en kunnen controleren wat er precies verschilt. Het ingebouwde hulpprogramma `reg.exe` werkt zowel in de opdrachtprompt als in PowerShell en biedt snelle subcommando's om sleutels te exporteren naar `.reg`-bestanden, te vergelijken en zonder interactieve dialoogvensters te importeren.

## Belangrijkste subcommando's en parameters

`reg.exe` werkt met verkorte hive-namen (`HKLM`, `HKCU`, `HKU`, `HKCR`, `HKCC`) en retourneert duidelijke exitcodes voor scripts.

| Subcommando | Belangrijke parameters | Functie |
| --- | --- | --- |
| `reg export` | `<sleutel> <bestand.reg> /y` | Exporteert een sleutel en alle subsleutels naar een `.reg`-bestand (`/y` overschrijft bestaand bestand) |
| `reg import` | `<bestand.reg>` | Importeert sleutels en waarden uit een `.reg`-bestand in het lokale register |
| `reg query` | `<sleutel> /v <waarde> /s` | Leest één specifieke waarde (`/v`) of zoekt recursief door alle subsleutels (`/s`) |
| `reg compare` | `<sleutel1> <sleutel2> /s /od` | Vergelijkt twee registersleutels; `/od` toont uitsluitend de verschillen |
| `reg save` | `<sleutel> <bestand.hiv>` | Slaat een sleutel op in binair hive-formaat (inclusief NTFS/registerrechten) |

## Stappenplan en commando's

Maak eerst een back-up van de doelsleutel voordat je wijzigingen aanbrengt. Gebruik altijd aanhalingstekens rond paden met spaties.

```cmd admin
mkdir C:\Temp\RegBackup 2>nul
reg export "HKLM\SOFTWARE\Policies\Microsoft\Edge" "C:\Temp\RegBackup\edge-voor.reg" /y
```

Controleer de huidige inhoud van een sleutel met `reg query` of zoek naar een specifieke waardenaam met `/f`.

```cmd safe
reg query "HKLM\SOFTWARE\Policies\Microsoft\Edge" /s
```

Vergelijk twee sleutels direct met `reg compare` (bijvoorbeeld om `HKLM` en `HKCU` naast elkaar te leggen), of vergelijk twee geëxporteerde `.reg`-bestanden in PowerShell om een wijziging voor en na een installatie vast te stellen.

```cmd safe
reg compare "HKLM\SOFTWARE\Policies\Microsoft\Edge" "HKCU\SOFTWARE\Policies\Microsoft\Edge" /s /od
```

```powershell safe
# Twee .reg-exports regel voor regel vergelijken in PowerShell
Compare-Object -ReferenceObject (Get-Content "C:\Temp\RegBackup\edge-voor.reg") `
               -DifferenceObject (Get-Content "C:\Temp\RegBackup\edge-na.reg")
```

Rol daarna een gecontroleerd `.reg`-bestand stil uit of zet de gemaakte back-up terug met `reg import`.

```cmd admin
reg import "C:\Temp\RegBackup\edge-voor.reg"
```

## Voorbeeld

Hieronder zie je de uitvoer van `reg export` gevolgd door een `reg compare`-vergelijking met verschillen tussen twee beleidssleutels.

```text output
C:\> reg export "HKLM\SOFTWARE\Policies\Microsoft\Edge" "C:\Temp\RegBackup\edge-voor.reg" /y
The operation completed successfully.

C:\> reg compare "HKLM\SOFTWARE\Policies\Microsoft\Edge" "HKCU\SOFTWARE\Policies\Microsoft\Edge" /s /od
< Value:  HKLM\SOFTWARE\Policies\Microsoft\Edge  HomepageLocation  REG_SZ  https://intranet.bedrijf.nl
< Value:  HKLM\SOFTWARE\Policies\Microsoft\Edge  RestoreOnStartup  REG_DWORD  0x4

Result Compared: Different
The operation completed successfully.
```

Het symbool `<` geeft aan dat de waarde alleen in de eerste sleutel (`HKLM`) voorkomt of daar een andere waarde heeft dan in de tweede sleutel (`HKCU`).

## Veelvoorkomende fouten

- **32-bits versus 64-bits weergave vergeten**: vanuit een 32-bits proces schrijft `reg import` standaard naar `WOW6432Node`. Voeg bij `reg export`, `reg query` of `reg import` op 64-bits Windows zo nodig `/reg:64` toe.
- **Ontbrekende kopregel in handmatig gemaakte `.reg`-bestanden**: een geldig `.reg`-bestand moet beginnen met `Windows Registry Editor Version 5.00` gevolgd door een lege regel, anders weigert `reg import` het bestand.
- **Back-up zonder beheerdersrechten terugzetten**: het importeren van sleutels onder `HKLM` mislukt stil of met `ERROR: Error accessing the registry` als de terminal niet als administrator draait.
- **Geen waarden verwijderen bij terugzetten**: `reg import` voegt waarden toe en overschrijft bestaande waarden, maar verwijdert geen nieuw bijgekomen sleutels. Gebruik `[-HKEY_...]` in het `.reg`-bestand of `reg delete` om overtollige sleutels op te ruimen.

## Controle achteraf

Controleer na het importeren direct met `reg query` of de verwachte waarden aanwezig zijn en controleer in CMD of `%ERRORLEVEL%` gelijk is aan `0`.

```cmd safe
reg query "HKLM\SOFTWARE\Policies\Microsoft\Edge" /v HomepageLocation
echo Exitcode: %ERRORLEVEL%
```
---
id: win-reg-ntuser-dat-default-profile
title: Standaardinstellingen voor nieuwe gebruikers aanpassen via Default NTUSER.DAT
category: windows
subcategory: Register en Beleid
description: Laad C:\Users\Default\NTUSER.DAT met reg load om standaard Windows-instellingen voor toekomstige gebruikersprofielen op een client vast te leggen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Register, CMD, PowerShell]
tags: [ntuser.dat, default-profile, reg-load, reg-unload, gebruikersprofiel, register, imaging, werkplekbeheer]
wp: [B1-K1-W1, B1-K1-W3]
related: [win-reg-hklm-hkcu-hku-structuur-uitleg, win-reg-reg-export-import-compare, register-veilig-wijzigen-powershell-backup]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een nieuwe gebruiker zich voor het eerst op een Windows-werkstation aanmeldt, kopieert Windows de verborgen map `C:\Users\Default` als basis voor het nieuwe profiel. Daarin staat het bestand `NTUSER.DAT`, dat de initiële `HKCU`-registerinstellingen bevat. Op standalone werkstations of bij het voorbereiden van gedeelde pc's kun je met `reg load` dit bestand tijdelijk koppelen, standaardinstellingen aanpassen (zoals bestandsextensies tonen) en de hive weer netjes ontkoppelen met `reg unload`.

## Belangrijkste onderdelen en commando's

Het rechtstreeks bewerken van `C:\Users\Default\NTUSER.DAT` heeft uitsluitend effect op gebruikers die zich daarna voor het eerst op de pc aanmelden; bestaande profielen blijven ongewijzigd.

| Stap / Onderdeel | Commando of pad | Functie |
| --- | --- | --- |
| Doelbestand | `C:\Users\Default\NTUSER.DAT` | Registerhive voor alle toekomstige gebruikersprofielen |
| Hive koppelen | `reg load HKU\DefaultUser ...` | Koppelt `NTUSER.DAT` tijdelijk op een eigen aankoppelpunt onder `HKU` |
| Waarde aanpassen | `reg add "HKU\DefaultUser\..."` | Schrijft de gewenste standaardinstelling in de geladen hive |
| Hive ontkoppelen | `reg unload HKU\DefaultUser` | Sluit het bestand af en schrijft wijzigingen definitief weg |
| Vooraf back-uppen | `Copy-Item` | Maakt een kopie van `NTUSER.DAT` voor veilig herstel bij fouten |

## Stappenplan en commando's

Maak eerst als administrator een reservekopie van `C:\Users\Default\NTUSER.DAT` voordat je de hive laadt.

```powershell change admin
# Reservekopie maken van het standaard profielregister
New-Item -Path "C:\Temp\DefaultBackup" -ItemType Directory -Force | Out-Null
Copy-Item -Path "C:\Users\Default\NTUSER.DAT" -Destination "C:\Temp\DefaultBackup\NTUSER.DAT.bak" -Force
```

Laad vervolgens `NTUSER.DAT` onder een tijdelijke naam zoals `HKU\DefaultUser`, voeg de gewenste instellingen toe en koppel de hive direct weer los. In dit voorbeeld schakelen we het tonen van bestandsextensies in (`HideFileExt = 0`) en het openen van Verkenner op *Deze pc* (`LaunchTo = 1`).

```cmd admin
reg load HKU\DefaultUser "C:\Users\Default\NTUSER.DAT"

reg add "HKU\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v HideFileExt /t REG_DWORD /d 0 /f
reg add "HKU\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v LaunchTo /t REG_DWORD /d 1 /f

reg query "HKU\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v HideFileExt
reg unload HKU\DefaultUser
```

Als je de sleutel via PowerShell hebt benaderd (bijvoorbeeld via een `HKU:` PSDrive), ruim dan eerst openstaande .NET-handles op voordat je `reg unload` uitvoert.

```powershell change admin
[gc]::Collect()
[gc]::WaitForPendingFinalizers()
reg unload HKU\DefaultUser
```

## Voorbeeld

Hieronder zie je de verwachte uitvoer bij het laden, aanpassen, controleren en ontkoppelen van `NTUSER.DAT` in een elevated opdrachtprompt.

```text output
C:\> reg load HKU\DefaultUser "C:\Users\Default\NTUSER.DAT"
The operation completed successfully.

C:\> reg add "HKU\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v HideFileExt /t REG_DWORD /d 0 /f
The operation completed successfully.

C:\> reg query "HKU\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced" /v HideFileExt

HKEY_USERS\DefaultUser\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced
    HideFileExt    REG_DWORD    0x0

C:\> reg unload HKU\DefaultUser
The operation completed successfully.
```

Zodra `reg unload` slaagt, is het bestand `C:\Users\Default\NTUSER.DAT` weer vrijgegeven en gereed voor nieuwe aanmeldingen.

## Veelvoorkomende fouten

- **`ERROR: Access is denied` bij `reg unload`**: een proces houdt nog een handle open op de geladen hive, vaak `regedit.exe` (nog geselecteerd op `DefaultUser`) of een PowerShell-object. Sluit Register-editor, voer `[gc]::Collect()` uit en herhaal `reg unload`.
- **Vergeten te ontkoppelen**: als `DefaultUser` geladen blijft, kan Windows bij de eerstvolgende nieuwe gebruiker `NTUSER.DAT` niet kopiëren, wat leidt tot een tijdelijk profiel of aanmeldfouten.
- **Gebruikersspecifieke paden hardcoded opnemen**: schrijf nooit paden met een vaste gebruikersnaam zoals `C:\Users\Beheerder\...` in het standaardprofiel; gebruik altijd omgevingsvariabelen zoals `%USERPROFILE%` met type `REG_EXPAND_SZ`.
- **Verwachten dat bestaande gebruikers veranderen**: bestaande accounts hebben hun eigen `NTUSER.DAT` al. Voor bestaande gebruikers gebruik je Groepsbeleid, Intune of een aanmeldscript.

## Controle achteraf

Controleer dat de tijdelijke sleutel `HKU\DefaultUser` niet meer bestaat en test het resultaat door een tijdelijk lokaal testaccount aan te melden of de waarde na herladen te controleren.

```cmd safe
reg query HKU\DefaultUser
```

De verwachte melding is `ERROR: The system was unable to find the specified registry key or value`, wat bevestigt dat de hive netjes is ontkoppeld.
---
id: win-reg-run-runonce-opstartlocaties
title: Opstartlocaties in het Windows-register auditen en beheren
category: windows
subcategory: Register en Beleid
description: Inspecteer en beheer automatische opstartprogramma's in de registersleutels Run, RunOnce en Policies\Explorer\Run voor troubleshooting en beveiligingsaudits.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Register, PowerShell, CMD]
tags: [run, runonce, opstartlocaties, autostart, persistence, register, audit, troubleshooting, beveiliging]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-sysinternals-autoruns-opstartanalyse, windows-clean-boot-diagnose, win-reg-hklm-hkcu-hku-structuur-uitleg]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-werkstation traag opstart, onverwachte foutmeldingen toont direct na het inloggen of verdacht gedrag vertoont, zijn de opstartsleutels in het register een van de eerste controlepunten. Zowel legitieme software (zoals Teams, OneDrive en printerutilities) als ongewenste software gebruikt `Run`- en `RunOnce`-sleutels om automatisch te starten. Met een gerichte audit breng je alle geregistreerde opstartitems in kaart en verwijder je verouderde of ongewenste vermeldingen veilig.

## Belangrijkste opstartlocaties in het register

Windows controleert meerdere sleutels voor zowel 64-bits als 32-bits toepassingen, verdeeld over machineniveau (`HKLM`) en gebruikersniveau (`HKCU`).

| Registerpad | Bereik | Gedrag |
| --- | --- | --- |
| `HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run` | Alle gebruikers (64-bit) | Start bij elke aanmelding van elke gebruiker |
| `HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run` | Alle gebruikers (32-bit) | Start 32-bits programma's bij elke aanmelding |
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | Huidige gebruiker | Start alleen voor deze gebruiker (geen adminrechten nodig om toe te voegen) |
| `HKLM\...\CurrentVersion\RunOnce` en `HKCU\...\RunOnce` | Machine / gebruiker | Wordt eenmalig uitgevoerd bij de volgende aanmelding en daarna verwijderd |
| `HKLM\...\Policies\Explorer\Run` en `HKCU\...\Policies\Explorer\Run` | Beleidsgestuurd | Opstartitems afgedwongen via Groepsbeleid; minder zichtbaar in Taakbeheer |

Een uitroepteken (`!`) voor een waardenaam in `RunOnce` zorgt ervoor dat Windows de waarde pas verwijdert nadat het commando is uitgevoerd. Een sterretje (`*`) zorgt dat een `RunOnce`-item zelfs in Veilige modus wordt uitgevoerd.

## Stappenplan en commando's

Inventariseer alle belangrijke opstartsleutels in één keer met PowerShell, zodat je direct ziet welke programma's vanuit welke sleutel worden gestart.

```powershell safe
$paden = @(
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run",
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce",
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce",
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\Explorer\Run",
    "HKCU:\Software\Microsoft\Windows\CurrentVersion\Policies\Explorer\Run"
)

foreach ($pad in $paden) {
    if (Test-Path $pad) {
        $item = Get-ItemProperty -Path $pad
        $item.PSObject.Properties | Where-Object { $_.Name -notlike "PS*" } | ForEach-Object {
            [PSCustomObject]@{
                Locatie  = $pad
                Naam     = $_.Name
                Commando = $_.Value
            }
        }
    }
}
```

Maak altijd eerst een back-up van de sleutel met `reg export` voordat je een ongewenste opstartvermelding verwijdert met `reg delete`.

```cmd admin
reg export "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" "C:\Temp\hkcu-run-backup.reg" /y
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v "OudeUpdater" /f
```

## Voorbeeld

Hieronder zie je een voorbeeld van de geconsolideerde audituitvoer op een Windows 11-werkstation.

```text output
Locatie                                                                 Naam            Commando
-------                                                                 ----            --------
HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run                     SecurityHealth  %windir%\system32\SecurityHealthSystray.exe
HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run         AcrobatAssist   "C:\Program Files (x86)\Common Files\Adobe\ARM\1.0\armsvc.exe"
HKCU:\Software\Microsoft\Windows\CurrentVersion\Run                     OneDrive        "C:\Users\j.bakker\AppData\Local\Microsoft\OneDrive\OneDrive.exe" /background
HKCU:\Software\Microsoft\Windows\CurrentVersion\Run                     OudeUpdater     "C:\Users\j.bakker\AppData\Local\Temp\updater.exe"
```

In dit voorbeeld valt `OudeUpdater` direct op omdat het uitvoerbare bestand vanuit een `Temp`-map wordt gestart. Dat vereist nader onderzoek voordat je het item verwijdert.

## Veelvoorkomende fouten

- **Alleen in Taakbeheer kijken**: Taakbeheer (tabblad *Opstart-apps*) toont niet alle opstartlocaties, zoals `RunOnce`, `Policies\Explorer\Run`, geplande taken en services. Gebruik bij diepgaand onderzoek aanvullend Sysinternals Autoruns.
- **Uitgeschakelde items over het hoofd zien**: wanneer een gebruiker een app uitschakelt in Taakbeheer, blijft de waarde in `Run` staan maar plaatst Windows een binaire vlag in `Explorer\StartupApproved\Run`.
- **Spookvermeldingen verwijderen zonder oorzaak aan te pakken**: veel applicaties (of ongewenste software) schrijven zichzelf bij de eerstvolgende start opnieuw in `HKCU\...\Run`. Controleer ook geplande taken en deïnstalleer de bronapplicatie.

## Controle achteraf

Herhaal de PowerShell-query op de gewijzigde sleutel of controleer met `reg query` dat het verwijderde item weg is en start het systeem opnieuw op om te testen of het niet terugkeert.

```cmd safe
reg query "HKCU\Software\Microsoft\Windows\CurrentVersion\Run"
```
---
id: win-pol-lgpo-lokaal-beleid-exporteren
title: Lokaal groepsbeleid exporteren en toepassen met LGPO.exe
category: windows
subcategory: Register en Beleid
description: Gebruik LGPO.exe uit de Microsoft Security Compliance Toolkit om lokaal groepsbeleid op standalone Windows-clients te back-uppen, te inspecteren en uit te rollen.
kind: procedure
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Groepsbeleid, LGPO, CMD]
tags: [lgpo, lokaal-groepsbeleid, registry.pol, gpo-backup, standalone, hardening, security-compliance-toolkit, uitrol]
wp: [B1-K1-W1, B1-K2-W2]
related: [windows-lokaal-groepsbeleid-gpedit-secpol, win-pol-secedit-beveiligingssjabloon-client, gpupdate-gpresult]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op werkstations die niet aan Active Directory of Microsoft Intune zijn gekoppeld — zoals kiosk-pc's, labopstellingen of losse beheerwerkstations — configureer je instellingen via het lokale groepsbeleid (`gpedit.msc`). Het handmatig herhalen van tientallen beleidsregels op elke pc is foutgevoelig. Met `LGPO.exe` (onderdeel van de gratis Microsoft Security Compliance Toolkit) exporteer je het volledige lokale groepsbeleid van een referentie-pc en pas je dat met één commando toe op andere clients.

## Belangrijkste parameters van LGPO.exe

`LGPO.exe` werkt met zowel volledige GPO-back-upmappen als leesbare tekstbestanden en de binaire `Registry.pol`-bestanden onder `C:\Windows\System32\GroupPolicy`.

| Parameter | Functie | Toepassing |
| --- | --- | --- |
| `/b <pad>` | Exporteert het huidige lokale groepsbeleid naar een GPO-back-upmap met unieke GUID | Basisconfiguratie van een referentie-pc vastleggen |
| `/g <pad>` | Importeert alle beleidsonderdelen uit een GPO-back-upmap op de doel-pc | Uitrollen van beleid op nieuwe of bestaande clients |
| `/parse /m <pad>` | Zet een binair Machine `Registry.pol`-bestand om naar leesbare tekst | Controleren welke instellingen precies in een `.pol`-bestand staan |
| `/parse /u <pad>` | Zet een binair User `Registry.pol`-bestand om naar leesbare tekst | Inspecteren van gebruikersbeleid |
| `/t <bestand.txt>` | Past beleidsregels rechtstreeks vanuit een LGPO-tekstbestand toe | Gerichte aanpassingen scripten zonder volledige back-up |
| `/v` | Uitgebreide (verbose) uitvoer | Troubleshooting tijdens import of export |

## Stappenplan en commando's

Download `LGPO.zip` uit de Microsoft Security Compliance Toolkit en plaats `LGPO.exe` in een beheermap zoals `C:\Tools\LGPO`. Maak op de referentie-pc eerst een export van het volledige lokale beleid.

```cmd admin
mkdir C:\Temp\LGPO-Export 2>nul
C:\Tools\LGPO\LGPO.exe /b C:\Temp\LGPO-Export
```

Wil je vooraf exact inzien welke registergebaseerde machine-instellingen er in het lokale beleid staan, converteer dan `Registry.pol` naar een leesbaar tekstbestand.

```cmd admin
C:\Tools\LGPO\LGPO.exe /parse /m C:\Windows\System32\GroupPolicy\Machine\Registry.pol > C:\Temp\machine-beleid.txt
type C:\Temp\machine-beleid.txt
```

Kopieer de map `C:\Temp\LGPO-Export` (inclusief de gegenereerde `{GUID}`-submap) naar de doel-pc en importeer het beleid met `/g`. Forceer daarna een beleidsverversing.

```cmd admin
C:\Tools\LGPO\LGPO.exe /g C:\Temp\LGPO-Export /v
gpupdate /force
```

## Voorbeeld

Hieronder zie je de uitvoer van `LGPO.exe /b` bij het maken van een back-up en een fragment van een geparst `Registry.pol`-bestand.

```text output
LGPO.exe v3.0 - Local Group Policy Object Utility

Creating GPO backup in "C:\Temp\LGPO-Export\{8A4B2E10-4C11-4F92-9B21-6D0A3E77C901}"

Backing up security template...
Backing up audit policy...
Backing up Registry.pol (Machine)...
Backing up Registry.pol (User)...

Backup completed successfully.
```

In het gegenereerde tekstbestand van `/parse` staan per regel de scope (`Computer` of `User`), het registerpad, de waardenaam en het type (bijvoorbeeld `DWORD:1`).

## Veelvoorkomende fouten

- **Verkeerde map opgeven bij `/g`**: geef bij `/g` de bovenliggende map of de specifieke `{GUID}`-map op waar `DomainSysvol` en `Backup.xml` in staan. Als de mapstructuur kapot is gekopieerd, vindt `LGPO.exe` geen geldige back-up.
- **Lokaal beleid combineren met domein-GPO's**: op een domein-pc overschrijven domein-GPO's conflicterende lokale instellingen bij de volgende `gpupdate`. Gebruik `LGPO.exe` vooral voor standalone clients of als lokale baseline zonder conflicterende domeinregels.
- **Vergeten een back-up te maken op de doel-pc**: maak vóór het toepassen van `/g` eerst een eigen `/b`-export op de doel-pc, zodat je bij problemen met beveiligings- of aanmeldinstellingen terug kunt.

## Controle achteraf

Controleer op de doel-pc met `gpresult /r` of het lokale beleid correct wordt gerapporteerd en verifieer in `gpedit.msc` of met `LGPO.exe /parse` dat de verwachte instellingen in `Registry.pol` aanwezig zijn.

```cmd admin
gpresult /r /scope:computer
```
---
id: win-pol-auditpol-client-beveiligingslog
title: Lokale beveiligingsauditing inspecteren en instellen met auditpol
category: windows
subcategory: Register en Beleid
description: Controleer en configureer gedetailleerde beveiligingsauditing op Windows-clients met auditpol, inclusief procescreatie (Event ID 4688) met opdrachtregelregistratie.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Beveiliging, CMD, PowerShell, Event Log]
tags: [auditpol, beveiligingslog, event-4688, procescreatie, aanmeldingen, auditing, security-log, incident-response]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-lokaal-groepsbeleid-gpedit-secpol, win-pol-secedit-beveiligingssjabloon-client, win-pol-lgpo-lokaal-beleid-exporteren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je op een Windows-werkstation wilt onderzoeken wie zich heeft aangemeld, waarom een account vergrendeld raakt of welke programma's zijn gestart, ben je afhankelijk van het Windows-beveiligingslogboek (`Security`). Standaard logt Windows lang niet alle gebeurtenissen, zoals het starten van nieuwe processen (Event ID `4688`). Met `auditpol.exe` bekijk en beheer je de geavanceerde audit-subcategorieën rechtstreeks vanaf de opdrachtregel.

## Belangrijkste subcommando's en subcategorieën

Gebruik op Nederlandstalige Windows-installaties bij voorkeur GUID's in scripts, omdat subcategorienamen vertaald kunnen zijn (bijvoorbeeld *Proces maken* in plaats van *Process Creation*).

| Onderdeel / GUID | Engelse naam | Doel en belangrijkste Event ID's |
| --- | --- | --- |
| `auditpol /get /category:*` | Alle categorieën | Toont de huidige auditstatus van alle subcategorieën |
| `{0CCE9215-69AE-11D9-BED3-505054503030}` | `Logon` | Geslaagde (`4624`) en mislukte (`4625`) aanmeldingen |
| `{0CCE922B-69AE-11D9-BED3-505054503030}` | `Process Creation` | Starten van processen (`4688`) voor troubleshooting en forensisch onderzoek |
| `{0CCE9235-69AE-11D9-BED3-505054503030}` | `User Account Management` | Aanmaken, wijzigen en vergrendelen van lokale accounts (`4720`, `4726`, `4740`) |
| `auditpol /backup /file:<pad>` | Back-up naar CSV | Slaat het huidige lokale auditbeleid op als CSV-bestand |
| `auditpol /restore /file:<pad>` | Herstel uit CSV | Herstelt een eerder opgeslagen auditbeleid |

## Stappenplan en commando's

Bekijk eerst het volledige huidige auditbeleid van het werkstation en maak een CSV-back-up voordat je wijzigingen aanbrengt.

```cmd admin
auditpol /get /category:*
auditpol /backup /file:C:\Temp\audit-backup.csv
```

Schakel vervolgens auditing voor *Process Creation* taalonafhankelijk in via de bijbehorende GUID en schakel tevens het vastleggen van de volledige opdrachtregel (`CommandLine`) in voor Event ID `4688`.

```cmd admin
auditpol /set /subcategory:{0CCE922B-69AE-11D9-BED3-505054503030} /success:enable /failure:enable
reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Audit" /v ProcessCreationIncludeCmdLine_Enabled /t REG_DWORD /d 1 /f
```

Lees daarna de meest recente `4688`-gebeurtenissen uit het beveiligingslogboek met PowerShell om de nieuwe processtarts inclusief opdrachtregel te controleren.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688} -MaxEvents 5 |
    Select-Object TimeCreated, Id, @{Name='Samenvatting'; Expression={ ($_.Message -split "`n")[0..8] -join " " }}
```

## Voorbeeld

Hieronder zie je een fragment van de uitvoer van `auditpol /get /category:*` na het inschakelen van *Process Creation*.

```text output
System audit policy
Category/Subcategory                      Setting
Logon/Logoff
  Logon                                   Success and Failure
  Logoff                                  Success
  Account Lockout                         Success and Failure
Detailed Tracking
  Process Creation                        Success and Failure
  Process Termination                     No Auditing
```

Na het activeren van `ProcessCreationIncludeCmdLine_Enabled` bevat elk nieuw `4688`-event het veld *Process Command Line*, zodat je exact ziet met welke parameters bijvoorbeeld `powershell.exe` of `cmd.exe` is gestart.

## Veelvoorkomende fouten

- **Subcategorienaam faalt op Nederlandse Windows**: commando's als `auditpol /set /subcategory:"Process Creation"` geven een fout op een Nederlands systeem. Gebruik altijd de GUID (`auditpol /list /subcategory:* /v` toont alle GUID's).
- **Overschreven door Groepsbeleid**: als *Audit: Force audit policy subcategory settings* via domein-GPO wordt beheerd, draait een domeinbeleid handmatige `auditpol`-wijzigingen bij de volgende `gpupdate` weer terug.
- **Te klein beveiligingslogboek**: procescreatie genereert veel gebeurtenissen. Als het `Security`-logboek op de standaard 20 MB blijft staan, worden oudere gebeurtenissen binnen enkele uren overschreven. Verhoog de maximale loggrootte indien nodig.

## Controle achteraf

Controleer de actieve status van de aangepaste subcategorie en verifieer dat de registerwaarde voor opdrachtregelregistratie op `0x1` staat.

```cmd admin
auditpol /get /subcategory:{0CCE922B-69AE-11D9-BED3-505054503030}
reg query "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System\Audit" /v ProcessCreationIncludeCmdLine_Enabled
```
---
id: win-pol-secedit-beveiligingssjabloon-client
title: Lokaal beveiligingsbeleid exporteren en vergelijken met secedit
category: windows
subcategory: Register en Beleid
description: Gebruik secedit om lokaal wachtwoordbeleid, accountvergrendeling en gebruikersrechten te exporteren naar een INF-sjabloon, te valideren en te vergelijken met een baseline.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Beveiliging, CMD, PowerShell]
tags: [secedit, beveiligingsbeleid, secpol, inf-sjabloon, wachtwoordbeleid, gebruikersrechten, baseline, compliance]
wp: [B1-K2-W2, B1-K1-W3]
related: [windows-lokaal-groepsbeleid-gpedit-secpol, windows-lokaal-wachtwoordbeleid-net-accounts, win-pol-lgpo-lokaal-beleid-exporteren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het lokale beveiligingsbeleid (`secpol.msc`) bevat kritieke instellingen zoals minimale wachtwoordlengte, vergrendelingsdrempels, beveiligingsopties en gebruikersrechten (`User Rights Assignment`, zoals wie zich lokaal of via RDP mag aanmelden). Met `secedit.exe` exporteer je deze configuratie naar een tekstbestand (`.inf`), vergelijk je een werkstation tegen een goedgekeurde beveiligingsbaseline en rol je gecontroleerde sjablonen reproduceerbaar uit.

## Belangrijkste parameters van secedit

`secedit` werkt met tekstuele beveiligingssjablonen (`.inf`) en een lokale analysetabel (`.sdb`).

| Subcommando | Belangrijke parameters | Functie |
| --- | --- | --- |
| `/export` | `/cfg <pad.inf> [/areas ...]` | Exporteert het huidige lokale beveiligingsbeleid naar een `.inf`-bestand |
| `/validate` | `<pad.inf>` | Controleert de syntaxis van een handmatig aangepast `.inf`-sjabloon |
| `/import` | `/db <pad.sdb> /cfg <pad.inf> /overwrite` | Laadt een baseline-sjabloon in een `.sdb`-database voor analyse |
| `/analyze` | `/db <pad.sdb> /log <pad.log>` | Vergelijkt het huidige systeem tegen de geladen `.sdb`-baseline |
| `/configure` | `/db <pad.sdb> /cfg <pad.inf> /areas ...` | Past instellingen uit het `.inf`-sjabloon toe op het lokale systeem |

Veelgebruikte waarden voor `/areas` zijn `SECURITYPOLICY` (account- en beveiligingsopties) en `USER_RIGHTS` (toewijzing van gebruikersrechten).

## Stappenplan en commando's

Exporteer eerst het volledige lokale beveiligingsbeleid van het werkstation naar een `.inf`-bestand en bekijk het wachtwoordbeleid en de gebruikersrechten.

```cmd admin
mkdir C:\Temp\SecAudit 2>nul
secedit /export /cfg C:\Temp\SecAudit\huidig-beleid.inf /areas SECURITYPOLICY USER_RIGHTS
```

Inspecteer de belangrijkste secties (`[System Access]` en `[Privilege Rights]`) in PowerShell of vergelijk twee geëxporteerde `.inf`-bestanden van verschillende werkstations.

```powershell safe
# Sectie System Access (wachtwoord- en vergrendelingsbeleid) bekijken
Get-Content "C:\Temp\SecAudit\huidig-beleid.inf" | Select-String -Pattern "Password|Lockout|SeRemoteInteractiveLogonRight"

# Twee werkstations vergelijken op beveiligingsbeleid
Compare-Object -ReferenceObject (Get-Content "C:\Temp\SecAudit\referentie.inf") `
               -DifferenceObject (Get-Content "C:\Temp\SecAudit\huidig-beleid.inf")
```

Wil je een client officieel toetsen tegen een goedgekeurde baseline zonder direct iets te wijzigen, valideer het sjabloon dan eerst, importeer het in een tijdelijke `.sdb`-database en voer `/analyze` uit.

```cmd admin
secedit /validate C:\Temp\SecAudit\baseline.inf
secedit /import /db C:\Temp\SecAudit\analyse.sdb /cfg C:\Temp\SecAudit\baseline.inf /overwrite
secedit /analyze /db C:\Temp\SecAudit\analyse.sdb /log C:\Temp\SecAudit\analyse.log /quiet
type C:\Temp\SecAudit\analyse.log
```

## Voorbeeld

Hieronder zie je een fragment van een geëxporteerd `.inf`-sjabloon van een Windows 11-client.

```text output
[System Access]
MinimumPasswordAge = 1
MaximumPasswordAge = 90
MinimumPasswordLength = 12
PasswordComplexity = 1
PasswordHistorySize = 12
LockoutBadCount = 5
ResetLockoutCount = 30
LockoutDuration = 30

[Privilege Rights]
SeRemoteInteractiveLogonRight = *S-1-5-32-544,*S-1-5-32-555
SeInteractiveLogonRight = *S-1-5-32-544,*S-1-5-32-545
```

De SID's met een sterretje (`*S-1-5-32-544` = Administrators, `*S-1-5-32-555` = Remote Desktop Users) maken het sjabloon onafhankelijk van de systeemtaal.

## Veelvoorkomende fouten

- **Groepsnamen in plaats van SID's gebruiken**: het opnemen van `Administrators` of `Gebruikers` in `[Privilege Rights]` werkt niet op systemen met een andere taal. Gebruik altijd SID's met voorloopsterretje (`*S-1-5-32-544`).
- **Onbedoeld alle rechten overschrijven met `/configure`**: wanneer je `USER_RIGHTS` toepast zonder bestaande vermeldingen te behouden, kun je accounts of services (zoals `SeServiceLogonRight`) uitsluiten. Beperk `/areas` altijd tot exact wat je wilt aanpassen en maak vooraf een export.
- **Verkeerde tekenreeks-codering**: sla handmatig bewerkte `.inf`-bestanden op als UTF-16 LE (Unicode) en test ze altijd met `secedit /validate` voordat je ze importeert of toepast.

## Controle achteraf

Controleer na het toepassen van een sjabloon het resultaat met een nieuwe `secedit /export` en controleer accountinstellingen snel via `net accounts`.

```cmd safe
net accounts
```
---
id: win-pol-gpo-processing-fast-logon-optimization
title: Fast Logon Optimization en synchrone groepsbeleidsverwerking op clients
category: windows
subcategory: Register en Beleid
description: Begrijp hoe Fast Logon Optimization de verwerking van groepsbeleid op Windows 10/11-werkstations versnelt en wanneer je synchrone netwerkverwerking moet inschakelen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Groepsbeleid, Active Directory, PowerShell]
tags: [fast-logon-optimization, syncforegroundpolicy, groepsbeleid, gpo, winlogon, gpresult, opstarttijd, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [gpupdate-gpresult, win-pol-lgpo-lokaal-beleid-exporteren, win-reg-reg-export-import-compare]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows 10- en Windows 11-werkstations in een Active Directory-domein lijkt een nieuw groepsbeleid (zoals Folder Redirection, software-installatie of schijfkoppelingen) soms pas na een tweede keer inloggen actief te worden. De oorzaak is vrijwel altijd *Fast Logon Optimization*: Windows meldt de gebruiker asynchroon aan met gecachte gegevens nog voordat het netwerk volledig gereed is, en verwerkt GPO's pas op de achtergrond. Door deze werking te begrijpen kun je bewust kiezen tussen snelle aanmelding en synchrone beleidsverwerking.

## Asynchrone versus synchrone verwerking

Het gedrag wordt aangestuurd via het beleid *Always wait for the network at computer startup and logon* (`Computer Configuration\Administrative Templates\System\Logon`).

| Modus | Registerwaarde `SyncForegroundPolicy` | Gedrag tijdens opstarten en aanmelden | Voordeel / aandachtspunt |
| --- | --- | --- | --- |
| Asynchroon (standaard op clients) | Niet aanwezig of `0` | Gebruiker logt direct in via cached credentials; GPO's draaien op achtergrond | Snellere aanmelding; sommige CSE's (zoals Folder Redirection) pas actief na volgende logon |
| Synchroon | `1` (`REG_DWORD`) | Windows wacht tot het netwerk en de domeincontroller bereikbaar zijn vóór het bureaublad laadt | Direct actuele GPO's, scripts en schijfkoppelingen; iets langere aanmeldtijd op trage Wi-Fi |

De bijbehorende registersleutel staat op `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\CurrentVersion\Winlogon` onder de waarde `SyncForegroundPolicy`. Sommige Client-Side Extensions (CSE's) dwingen eenmalig een synchrone verwerking af bij de volgende logon zodra ze een wijziging detecteren.

## Stappenplan en commando's

Controleer eerst of `SyncForegroundPolicy` op het werkstation is ingesteld via beleid en bekijk de meest recente Group Policy-verwerkingsgebeurtenissen in het logboek `Microsoft-Windows-GroupPolicy/Operational`.

```powershell safe
# Controleren of synchrone verwerking via beleid is afgedwongen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\CurrentVersion\Winlogon" -Name "SyncForegroundPolicy" -ErrorAction SilentlyContinue

# Start- en eindgebeurtenissen van recente GPO-verwerking bekijken (4000/4001 = start, 8000/8001 = voltooid)
Get-WinEvent -FilterHashtable @{
    LogName = 'Microsoft-Windows-GroupPolicy/Operational'
    Id      = 4000, 4001, 8000, 8001
} -MaxEvents 10 | Select-Object TimeCreated, Id, Message
```

Genereer een volledig HTML-rapport met `gpresult` om exact te zien of de laatste voorgrondverwerking synchroon of asynchroon liep en hoe lang elke extensie duurde.

```cmd admin
gpresult /h C:\Temp\gpo-rapport.html /f
```

Moet een werkstation (bijvoorbeeld een vaste desktop op bekabeld LAN) altijd wachten op het netwerk voordat het bureaublad start, configureer dit dan via Groepsbeleid of — voor lokale testdoeleinden — via het register.

```cmd admin
reg add "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\CurrentVersion\Winlogon" /v SyncForegroundPolicy /t REG_DWORD /d 1 /f
```

## Voorbeeld

Hieronder zie je een voorbeeld van de gebeurtenissen uit `Microsoft-Windows-GroupPolicy/Operational` waarmee je de doorlooptijd van computer- en gebruikersbeleid beoordeelt.

```text output
TimeCreated          Id   Message
-----------          --   -------
14-12-2026 08:41:12  4000 Starting Computer Boot Policy Processing for CORP\WKS-042$...
14-12-2026 08:41:15  8000 Completed Computer Boot Policy Processing in 3 seconds.
14-12-2026 08:41:28  4001 Starting User Logon Policy Processing for CORP\j.bakker...
14-12-2026 08:41:31  8001 Completed User Logon Policy Processing in 3 seconds.
```

In het HTML-rapport van `gpresult /h` staat onder *Component Status* en *Summary* vermeld of de verwerking via *Fast Link* verliep en of voorgrondverwerking asynchroon of synchroon was.

## Veelvoorkomende fouten

- **Synchrone verwerking aanzetten voor thuiswerklaptops**: bij laptops die buiten het bedrijfsnetwerk (zonder pre-logon VPN) opstarten, kan het wachten op het netwerk de aanmelding onnodig vertragen tot de netwerktime-out verstrijkt.
- **Alleen `gpupdate` draaien bij Folder Redirection**: sommige extensies werken uitsluitend tijdens voorgrondverwerking bij het aanmelden. Gebruik `gpupdate /force /boot` of `/logoff` wanneer directe toepassing vereist is.
- **Netwerkkaart vertraagt door Spanning Tree (STP)**: als een switchpoort geen PortFast gebruikt, komt de netwerklink pas na 30 seconden op, waardoor Fast Logon Optimization steevast zonder domeincontroller inlogt.

## Controle achteraf

Herstart het werkstation, meld aan en controleer in het nieuwe `gpresult /h`-rapport én via `reg query` dat het beleid actief is en dat alle gewenste GPO-instellingen al bij de eerste aanmelding zijn toegepast.

```cmd safe
reg query "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\CurrentVersion\Winlogon" /v SyncForegroundPolicy
```
---
id: win-sys-msconfig-boot-opties-diagnostiek
title: Systeemconfiguratie (msconfig) en opstartopties veilig gebruiken
category: windows
subcategory: Diagnostiek en Herstel
description: Gebruik msconfig en de opstartopties Minimal, Network en Boot log veilig voor probleemoplossing zonder jezelf buiten te sluiten via Windows Hello of BitLocker.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Diagnostiek, Opstarten, CMD]
tags: [msconfig, systeemconfiguratie, safe-boot, minimal, network, boot-log, ntbtlog, clean-boot, troubleshooting]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-clean-boot-diagnose, windows-veilige-modus-onderzoek, win-sys-bcdedit-dualboot-timeout-hypervisor]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met het hulpprogramma Systeemconfiguratie (`msconfig.exe`) kun je een Windows-client tijdelijk in een afgeslankte configuratie opstarten om instabiliteit, stuurprogramma-conflicten of haperende achtergrondservices te isoleren. Omdat `msconfig` rechtstreeks wijzigingen wegschrijft naar de Boot Configuration Data (BCD) en de servicestarttypen, is het essentieel om de opties correct in te zetten en na afloop weer terug te draaien.

## Belangrijkste opstartopties op het tabblad Opstarten (Boot)

Op het tabblad *Opstarten* (Boot) schrijf je diagnostische vlaggen rechtstreeks naar het actieve BCD-item.

| Optie in msconfig | Onderliggende BCD-instelling | Functie en inzet |
| --- | --- | --- |
| `Safe boot` -> `Minimal` | `safeboot Minimal` | Start Veilige modus met minimale drivers en zonder netwerk |
| `Safe boot` -> `Network` | `safeboot Network` | Start Veilige modus inclusief netwerkdrivers (voor bekabeld LAN en downloads) |
| `Safe boot` -> `Alternate shell` | `safeboot AlternateShell` | Start Veilige modus met alleen een opdrachtprompt (geen Verkenner-shell) |
| `Boot log` | `bootlog Yes` | Logt elke geladen en overgeslagen driver naar `C:\Windows\ntbtlog.txt` |
| `Base video` | `vga Yes` | Forceert de standaard Microsoft Basic Display-driver bij beeldschermproblemen |
| `OS boot information` | `sos Yes` | Toont tijdens het opstarten live welke drivers worden geladen |

Op het tabblad *Services* vink je altijd eerst **Alle Microsoft-services verbergen** aan voordat je niet-Microsoft-services uitschakelt voor een Clean Boot.

## Stappenplan en commando's

Start Systeemconfiguratie vanuit het dialoogvenster Uitvoeren (`Win + R`) of via de opdrachtprompt met beheerdersrechten.

```cmd admin
msconfig.exe
```

Wil je zonder GUI-schermen controleren welke diagnostische opties `msconfig` in de opstartconfiguratie heeft gezet (bijvoorbeeld voordat je opnieuw opstart), lees dan het actieve BCD-item uit.

```cmd admin
bcdedit /enum {current}
```

Wanneer je **Boot log** hebt ingeschakeld en de pc opnieuw hebt opgestart, analyseer je `C:\Windows\ntbtlog.txt` in PowerShell om snel te zien welke stuurprogramma's niet zijn geladen.

```powershell safe
# Alle niet-geladen drivers uit het Windows-opstartlogboek filteren
Select-String -Path "C:\Windows\ntbtlog.txt" -Pattern "BOOTLOG_NOT_LOADED" | Select-Object -First 20
```

Om een per ongeluk achtergebleven Veilige modus-vlag via de opdrachtprompt (of vanuit WinRE) weer op te heffen, verwijder je de `safeboot`-waarde rechtstreeks uit BCD.

```cmd admin
bcdedit /deletevalue {current} safeboot
bcdedit /deletevalue {current} bootlog
```

## Voorbeeld

Hieronder zie je een fragment van `C:\Windows\ntbtlog.txt` na een diagnostische herstart met *Boot log* ingeschakeld.

```text output
Microsoft (R) Windows (R) Version 10.0 (Build 22631)
12 14 2026 09:12:04.500
BOOTLOG_LOADED \SystemRoot\system32\ntoskrnl.exe
BOOTLOG_LOADED \SystemRoot\System32\drivers\ACPI.sys
BOOTLOG_NOT_LOADED \SystemRoot\System32\drivers\dxgkrnl.sys
BOOTLOG_NOT_LOADED \SystemRoot\System32\DRIVERS\ndis.sys
```

Een aantal `BOOTLOG_NOT_LOADED`-regels is normaal (bijvoorbeeld voor apparaten die niet aanwezig zijn of meerdere pogingen tijdens vroege boot), maar een driver die helemaal niet voorkomt als `BOOTLOG_LOADED` terwijl het apparaat faalt, wijst gericht op de oorzaak.

## Veelvoorkomende fouten

- **Gebruik van *Diagnostisch opstarten* op een pc met Windows Hello-pincode**: *Diagnostisch opstarten* op het tabblad *Algemeen* schakelt essentiële Microsoft-services uit, waardoor inloggen met een pincode niet meer werkt. Ken altijd het echte accountwachtwoord (of gebruik *Selectief opstarten* met Microsoft-services ingeschakeld).
- **Safe boot vergeten uit te vinken**: anders dan een eenmalige herstart via `Shift + Opnieuw opstarten` blijft `msconfig` -> `Safe boot` permanent actief bij elke herstart totdat je het vinkje weer weghaalt.
- **Wi-Fi verwachten in Safe boot -> Network**: in Veilige modus met netwerkondersteuning werken draadloze netwerkkaarten vaak niet. Gebruik bij voorkeur een bedrade ethernetverbinding.

## Controle achteraf

Zet na afloop van de diagnose op het tabblad *Algemeen* de keuze terug op **Normaal opstarten**, haal vinkjes op *Opstarten* weg en verifieer met `bcdedit /enum {current}` dat `safeboot` en `bootlog` verdwenen zijn.

```cmd admin
bcdedit /enum {current} | findstr /i "safeboot bootlog vga sos"
```

Als dit commando geen uitvoer geeft, zijn alle diagnostische opstartvlaggen netjes verwijderd.
---
id: win-sys-bcdedit-dualboot-timeout-hypervisor
title: bcdedit op een Windows-client: standaard OS, timeout en hypervisorlaunchtype
category: windows
subcategory: Diagnostiek en Herstel
description: Beheer de Windows Boot Configuration Data met bcdedit om een back-up te maken, het standaard besturingssysteem en de keuzetimeout in te stellen en de hypervisor te schakelen.
kind: command
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, BCD, Hyper-V, CMD]
tags: [bcdedit, dualboot, timeout, hypervisorlaunchtype, bootmanager, hyper-v, wsl2, opstartbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-opstartproblemen-bcdedit-winre, win-sys-msconfig-boot-opties-diagnostiek, windows-veilige-modus-onderzoek]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Boot Configuration Data (BCD) bepaalt welk besturingssysteem opstart, hoe lang het keuzemenu zichtbaar blijft en met welke kernel- en virtualisatieopties Windows laadt. Met `bcdedit.exe` beheer je deze opstartinstellingen op een Windows 10/11-client rechtstreeks vanaf de opdrachtregel. Dat is vooral handig bij dualboot-opstellingen en wanneer je de Windows-hypervisor tijdelijk wilt uitschakelen of juist activeren voor Hyper-V, WSL 2 of andere virtualisatiesoftware.

## Belangrijkste bcdedit-commando's

Voer `bcdedit` altijd uit vanuit een opdrachtprompt of PowerShell-sessie met beheerdersrechten en maak vóór elke wijziging een back-up.

| Commando | Functie | Opmerking |
| --- | --- | --- |
| `bcdedit /enum` | Toont de bootmanager en alle geconfigureerde OS-ingangen | Gebruik `/v` om volledige GUID's in plaats van `{current}` te zien |
| `bcdedit /export <pad>` | Maakt een volledige back-up van de BCD-opslag | Altijd uitvoeren vóór wijzigingen |
| `bcdedit /import <pad>` | Herstelt een eerder geëxporteerde BCD-back-up | Overschrijft de huidige BCD-opslag |
| `bcdedit /default {guid}` | Stelt het standaard besturingssysteem in bij dualboot | Vervang `{guid}` door de exacte identifier uit `/enum` |
| `bcdedit /timeout <sec>` | Stelt de wachttijd van het opstartmenu in seconden in | Bijvoorbeeld `10` voor dualboot of `3` voor snelle start |
| `bcdedit /set {current} hypervisorlaunchtype <auto\|off>` | Schakelt het laden van de Windows-hypervisor in of uit | Vereist herstart om actief te worden |

## Stappenplan en commando's

Maak eerst een back-up van de huidige BCD-configuratie en vraag alle ingangen inclusief volledige GUID's op.

```cmd admin
mkdir C:\Temp\BCDBackup 2>nul
bcdedit /export C:\Temp\BCDBackup\bcd-backup.dat
bcdedit /enum /v
```

Pas bij een dualboot-systeem het standaard OS, de weergavenaam en de timeout van het opstartmenu aan.

```cmd admin
bcdedit /default {8c4f1d22-9a10-11ef-81b4-a4bb6d12e801}
bcdedit /timeout 10
bcdedit /set {current} description "Windows 11 Pro - Productie"
```

Wil je de Windows-hypervisor tijdelijk uitschakelen (bijvoorbeeld bij testen met oudere type-2 hypervisors) of juist weer inschakelen voor Hyper-V en WSL 2, gebruik dan `hypervisorlaunchtype`. Let op: in PowerShell moet je `{current}` tussen aanhalingstekens plaatsen (`"{current}"`).

```cmd admin
REM Hypervisor uitschakelen (WSL 2 en Hyper-V werken dan niet)
bcdedit /set {current} hypervisorlaunchtype off

REM Hypervisor weer inschakelen (standaard voor Hyper-V, WSL 2 en VBS)
bcdedit /set {current} hypervisorlaunchtype auto
```

## Voorbeeld

Hieronder zie je een verkorte uitvoer van `bcdedit /enum` op een Windows 11-werkstation.

```text output
Windows Boot Manager
--------------------
identifier              {bootmgr}
device                  partition=\Device\HarddiskVolume1
description             Windows Boot Manager
default                 {current}
displayorder            {current}
                        {8c4f1d22-9a10-11ef-81b4-a4bb6d12e801}
timeout                 10

Windows Boot Loader
-------------------
identifier              {current}
device                  partition=C:
path                    \WINDOWS\system32\winload.efi
description             Windows 11 Pro - Productie
osdevice                partition=C:
systemroot              \WINDOWS
hypervisorlaunchtype    Auto
```

Je ziet hier direct dat de timeout op `10` seconden staat, dat er twee vermeldingen in `displayorder` aanwezig zijn en dat `hypervisorlaunchtype` op `Auto` staat.

## Veelvoorkomende fouten

- **Accolades zonder aanhalingstekens in PowerShell**: in PowerShell wordt `{current}` geïnterpreteerd als een scriptblok, waardoor `bcdedit /set {current} ...` faalt. Gebruik in PowerShell altijd `bcdedit /set "{current}" hypervisorlaunchtype auto` of voer het uit in CMD.
- **BitLocker-herstelmelding na BCD-wijziging**: op systemen met BitLocker kan het aanpassen van bepaalde opstartparameters of het schakelen van de hypervisor/VBS een BitLocker-herstelsleutel uitlokken. Houd de 48-cijferige herstelsleutel altijd bij de hand of pauzeer BitLocker tijdelijk voor één herstart (`Suspend-BitLocker -MountPoint "C:" -RebootCount 1`).
- **WSL 2 en Geheugenintegriteit werken niet meer na `off`**: met `hypervisorlaunchtype off` zijn Hyper-V, WSL 2, Windows Sandbox en Virtualization-based Security (VBS) uitgeschakeld totdat je de waarde terugzet op `auto` en herstart.

## Controle achteraf

Controleer na het wijzigen en herstarten zowel de BCD-instelling als de daadwerkelijke hypervisorstatus via PowerShell.

```powershell safe
bcdedit /enum "{current}" | Select-String -Pattern "description|hypervisorlaunchtype"
(Get-CimInstance -ClassName Win32_ComputerSystem).HypervisorPresent
```

Wanneer `hypervisorlaunchtype` op `Auto` staat en de hardwarevirtualisatie in BIOS/UEFI actief is, retourneert `HypervisorPresent` de waarde `True`.
