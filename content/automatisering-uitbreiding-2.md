---
id: powershell-pipeline-objects-select-where
title: PowerShell pipeline en objecten: Get-Member, Select-Object, Where-Object, Sort-Object en Group-Object
category: automatisering
subcategory: PowerShell
description: Werken met objecten in de PowerShell-pipeline: eigenschappen onderzoeken met Get-Member, filteren met Where-Object, kiezen en berekenen met Select-Object, sorteren met Sort-Object, groeperen met Group-Object en meten met Measure-Object.
kind: reference
platform: Windows 10/11, Windows Server, Linux, macOS (PowerShell 5.1 / 7+)
difficulty: beginner
tech: [PowerShell, Windows, Scripting]
tags: [powershell, pipeline, objecten, objects, Get-Member, gm, Select-Object, select, Where-Object, where, Sort-Object, sort, Group-Object, Measure-Object, ForEach-Object, Format-Table, Format-List, calculated properties, ExpandProperty, PSCustomObject, $_, $PSItem, filteren, sorteren, groeperen]
wp: [P2-K1-W2, B1-K1-W3, B1-K2-W2]
related: [powershell-basis, powershell-csv-json-xml-verwerken, powershell-cim-wmi-systeeminventaris, powershell-foutafhandeling-try-catch, powershell-service-controle]
status: official
errorcodes: []
source: Microsoft Learn - about_Pipelines | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pipelines | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Select-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/select-object | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Where-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/where-object | official | niet live gecontroleerd (2026-12)
---
## Doel

In klassieke shells zoals CMD of Bash geef je via de pipe (`|`) **platte tekst** door van het ene commando naar het andere. In PowerShell geef je geen tekst door, maar **gestructureerde .NET-objecten** met benoemde eigenschappen (*properties*) en acties (*methods*). Daardoor hoef je geen tekstkolommen uit elkaar te knippen om bijvoorbeeld een bestandsgrootte op te tellen of een specifieke service te stoppen.

## Wanneer gebruik je dit?

- Je wilt snel uit honderden services, processen, bestanden of AD-accounts precies de relevante items filteren.
- Je wilt een compact overzicht of CSV-rapport maken met alleen de gewenste kolommen of berekende waarden (zoals schijfruimte in GB).
- Je wilt resultaten sorteren op verbruik, groeperen op status of totalen en gemiddelden berekenen zonder Excel te openen.

## Overzicht van de belangrijkste pipeline-cmdlets

| Cmdlet | Alias | Doel |
| --- | --- | --- |
| `Get-Member` | `gm` | Toont het objecttype en alle beschikbare eigenschappen en methoden |
| `Where-Object` | `where`, `?` | Filtert objecten op basis van een voorwaarde |
| `Select-Object` | `select` | Kiest specifieke eigenschappen, aantallen of maakt berekende kolommen |
| `Sort-Object` | `sort` | Sorteert objecten oplopend of aflopend op een of meer eigenschappen |
| `Group-Object` | `group` | Groepeert objecten met dezelfde eigenschapswaarde en telt ze |
| `Measure-Object` | `measure` | Berekent aantal, som, gemiddelde, minimum en maximum |
| `ForEach-Object` | `foreach`, `%` | Voert voor elk object in de pipeline een eigen actie uit |

> [!TIP] Gebruik aliassen zoals `?` of `select` gerust interactief in de terminal, maar schrijf in opgeslagen scripts altijd de volledige cmdlet-namen (`Where-Object`, `Select-Object`). Dat houdt scripts leesbaar voor collega's.

## Stap 1: Objecten verkennen met Get-Member

PowerShell toont in de terminal vaak maar een paar standaardkolommen. Een object heeft meestal veel meer eigenschappen. Met `Get-Member` zie je wat er echt in een object zit, en met `Select-Object -First 1 -Property *` zie je direct voorbeeldwaarden van alle eigenschappen:

```powershell safe
Get-Service | Get-Member
Get-Service | Select-Object -First 1 -Property *
```

Je ziet bij `Get-Member` het exacte type (bijvoorbeeld `System.ServiceProcess.ServiceController`), welke **Properties** je kunt uitlezen (zoals `Name`, `Status`, `StartType`) en welke **Methods** het object ondersteunt.

## Stap 2: Filteren met Where-Object (en Filter Left)

Met `Where-Object` houd je alleen de objecten over die aan jouw voorwaarde voldoen. Binnen het scriptblok `{ ... }` verwijst `$_` (of het duidelijkere `$PSItem`) naar het huidige object in de pipeline.

```powershell safe
# Scriptblok-notatie (geschikt voor elke voorwaarde en combinaties met -and / -or)
Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' }

# Vereenvoudigde notatie (voor een enkele simpele vergelijking)
Get-Service | Where-Object Status -eq 'Running'
```

Veelgebruikte vergelijkingsoperatoren in PowerShell (standaard hoofdletterongevoelig; zet `c` ervoor zoals `-ceq` voor hoofdlettergevoelig):

| Operator | Betekenis | Voorbeeld |
| --- | --- | --- |
| `-eq` / `-ne` | Gelijk aan / niet gelijk aan | `$_.Status -eq 'Running'` |
| `-gt` / `-ge` | Groter dan / groter of gelijk | `$_.Length -gt 10MB` |
| `-lt` / `-le` | Kleiner dan / kleiner of gelijk | `$_.CPU -lt 5` |
| `-like` | Tekstvergelijking met wildcards (`*`, `?`) | `$_.Name -like 'Win*'` |
| `-match` | Reguliere expressie (regex) | `$_.Name -match '^SRV-[A-Z]+0[1-9]$'` |
| `-in` / `-notin` | Waarde komt voor in een lijst | `$_.Extension -in '.log', '.tmp'` |
| `-contains` | Collectie (links) bevat waarde (rechts) | `$_.Groups -contains 'Beheer'` |

### Het principe: Filter Left

Probeer altijd zo ver mogelijk **links** in de pipeline te filteren. Als de bron-cmdlet een eigen parameter zoals `-Filter` of `-Name` heeft, filtert die al voordat PowerShell duizenden objecten aanmaakt en door de pipeline stuurt:

```powershell safe
# Langzamer: haalt eerst alle bestanden op en filtert daarna
Get-ChildItem -Path 'C:\Windows\Logs' -Recurse -File | Where-Object { $_.Extension -eq '.log' }

# Sneller (Filter Left): filtert direct bij de bestandssysteemprovider
Get-ChildItem -Path 'C:\Windows\Logs' -Recurse -File -Filter '*.log'
```

## Stap 3: Kolommen kiezen, uitpakken en berekenen met Select-Object

Met `Select-Object` bepaal je welke eigenschappen of hoeveel objecten je wilt behouden:

```powershell safe
# Alleen specifieke kolommen en de eerste 5 resultaten
Get-Process | Sort-Object -Property WorkingSet64 -Descending | Select-Object -First 5 -Property Name, Id, WorkingSet64

# Unieke waarden ophalen
Get-Service | Select-Object -Property StartType -Unique

# Een enkele eigenschap als losse waarde (string/getal) uitpakken in plaats van een object met kolomkop
Get-Service -Name 'Spooler' | Select-Object -ExpandProperty DisplayName
```

Met een **calculated property** (een hashtable met `Name` en `Expression`) voeg je direct berekende kolommen toe, zoals grootte in MB in plaats van bytes:

```powershell safe
Get-ChildItem -Path 'C:\Beheer\Logs' -File |
    Select-Object -Property Name,
        LastWriteTime,
        @{ Name = 'GrootteMB'; Expression = { [math]::Round($_.Length / 1MB, 2) } }
```

## Stap 4: Sorteren, groeperen en meten

Combineer `Sort-Object`, `Group-Object` en `Measure-Object` om direct beheeroverzichten te maken:

```powershell safe
# Services tellen per status zonder alle losse objecten te tonen
Get-Service | Group-Object -Property Status -NoElement

# Totale en gemiddelde grootte van logbestanden berekenen
Get-ChildItem -Path 'C:\Beheer\Logs' -File -Filter '*.log' |
    Measure-Object -Property Length -Sum -Average -Maximum |
    Select-Object Count,
        @{ Name = 'TotaalMB'; Expression = { [math]::Round($_.Sum / 1MB, 2) } },
        @{ Name = 'MaxMB'; Expression = { [math]::Round($_.Maximum / 1MB, 2) } }
```

## Format-Table en Format-List: Filter Left, Format Right

Cmdlets die beginnen met `Format-` (`Format-Table`, `Format-List`, `Format-Wide`) zetten echte objecten om in speciale **opmaakobjecten** die alleen bedoeld zijn voor het scherm. Plaats een `Format-*`-cmdlet daarom altijd helemaal aan het einde van de pipeline, en nooit voor `Where-Object`, `Select-Object` of `Export-Csv`.

```powershell safe
# Goed: eerst filteren, selecteren en sorteren, als allerlaatste opmaken voor weergave
Get-Service |
    Where-Object { $_.StartType -eq 'Automatic' -and $_.Status -eq 'Stopped' } |
    Select-Object -Property Name, DisplayName, Status |
    Sort-Object -Property Name |
    Format-Table -AutoSize
```

## Voorbeeld en voorbeelduitvoer

Op server `SRV-APP01` vraag je de 5 grootste logbestanden in `C:\Beheer\Logs` op en groepeer je alle services op opstarttype:

```powershell safe
Get-ChildItem -Path 'C:\Beheer\Logs' -File -Filter '*.log' |
    Sort-Object -Property Length -Descending |
    Select-Object -First 3 -Property Name,
        @{ Name = 'GrootteMB'; Expression = { [math]::Round($_.Length / 1MB, 2) } },
        LastWriteTime
```

Voorbeelduitvoer (fictieve bestandsnamen en groottes):

```text output
Name                 GrootteMB LastWriteTime
----                 --------- -------------
app-2026-11-30.log       48.72 30-11-2026 23:59:10
app-2026-11-29.log       41.15 29-11-2026 23:59:04
audit-2026-11-30.log     12.40 30-11-2026 23:55:00
```

Voorbeelduitvoer van `Get-Service | Group-Object -Property Status -NoElement`:

```text output
Count Name
----- ----
  142 Stopped
   98 Running
```

## Veelvoorkomende fouten

- **`Format-Table` voor `Export-Csv` of `Where-Object` zetten.** In je CSV verschijnen dan alleen interne klassenamen zoals `Microsoft.PowerShell.Commands.Internal.Format.FormatStartData`. Verwijder `Format-Table` en gebruik `Select-Object` om kolommen te kiezen.
- **`=` gebruiken in plaats van `-eq`.** In PowerShell is `=` altijd een toewijzing, nooit een vergelijking. `Where-Object { $_.Status = 'Running' }` geeft een fout of onverwacht gedrag; gebruik `-eq`.
- **`-contains` gebruiken voor deelstrings.** `-contains` controleert of een **array** een exact item bevat (`'A','B' -contains 'A'`). Voor een stukje tekst binnen een string gebruik je `-like '*tekst*'` of `-match 'tekst'`.
- **Vergeten van `-ExpandProperty` bij invoer voor andere cmdlets.** `Select-Object Name` levert nog steeds objecten op met een eigenschap `Name`. Verwacht een vervolgcommando pure strings, gebruik dan `Select-Object -ExpandProperty Name`.
- **Verkeerde eigenschapsnaam raden.** De kolomkop op het scherm (zoals `CPU(s)` of `WS(K)` bij `Get-Process`) is niet altijd de echte eigenschapsnaam (`CPU`, `WorkingSet64`). Controleer altijd eerst met `Get-Member`.

## Controle achteraf

1. Controleer bij onverwachte lege uitvoer met `Get-Member` of de eigenschapsnaam exact klopt en welk datatype de eigenschap heeft (tekst, getal of datum).
2. Test een lange pipeline stap voor stap: voeg eerst `Select-Object -First 5` toe voordat je een actie met `ForEach-Object` of een export op duizenden objecten uitvoert.
3. Controleer bij opdrachten die iets wijzigen altijd eerst het resultaat met `-WhatIf` (indien ondersteund door de doel-cmdlet) voordat je de wijziging echt doorvoert.

---
id: powershell-modules-psgallery-profiel
title: PowerShell-modules, PowerShell Gallery en het PowerShell-profiel ($PROFILE)
category: automatisering
subcategory: PowerShell
description: PowerShell-modules vinden, veilig installeren vanuit de PowerShell Gallery, importeren en bijwerken met PowerShellGet en PSResourceGet, plus je werkomgeving aanpassen via het PowerShell-profiel ($PROFILE).
kind: procedure
platform: Windows 10/11, Windows Server, PowerShell 5.1 / 7+
difficulty: gemiddeld
tech: [PowerShell, PowerShellGet, PSGallery, Windows]
tags: [powershell, modules, psgallery, PowerShell Gallery, Install-Module, Find-Module, Update-Module, Uninstall-Module, Save-Module, Import-Module, Get-Module, PSModulePath, PSRepository, Set-PSRepository, PSResourceGet, Install-PSResource, $PROFILE, profiel, profile, CurrentUser, AllUsers, NuGet, ExecutionPolicy, NoProfile]
wp: [P2-K1-W2, B1-K1-W3, B1-K2-W1]
related: [powershell-basis, powershell-secrets-credentials, powershell-pipeline-objects-select-where, powershell-foutafhandeling-try-catch, entra-id-gebruikers-groepen-graph]
status: official
errorcodes: [PSSecurityException, Unable to resolve package source, Authenticode]
source: Microsoft Learn - about_Modules | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_modules | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - PowerShellGet en PSGallery | https://learn.microsoft.com/en-us/powershell/gallery/powershellget/install-powershellget | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - about_Profiles | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_profiles | official | niet live gecontroleerd (2026-12)
---
## Doel

PowerShell is standaard al krachtig, maar de echte uitbreidbaarheid komt uit **modules**: gebundelde pakketten met cmdlets en functies voor bijvoorbeeld Active Directory, Microsoft Graph, SecretManagement of Excel-export. Via de **PowerShell Gallery** installeer en onderhoud je deze modules centraal. Met het **PowerShell-profiel (`$PROFILE`)** richt je daarnaast je eigen interactieve terminal in met handige functies, aliassen of een duidelijke prompt.

## Wanneer gebruik je dit?

- Je hebt extra beheercmdlets nodig (zoals `Microsoft.PowerShell.SecretManagement`, `Microsoft.Graph` of `ImportExcel`).
- Je wilt controleren welke versie van een module op een beheerwerkstation of server staat en deze veilig bijwerken of offline uitrollen.
- Je wilt dat bepaalde instellingen, snelkoppelingen of een eigen prompt automatisch laden telkens wanneer je PowerShell opent.

## Geïnstalleerde modules onderzoeken en laden

PowerShell zoekt automatisch naar modules in de mappen die in `$env:PSModulePath` staan en laadt een module meestal vanzelf (*module auto-loading*) zodra je een cmdlet eruit aanroept.

```powershell safe
# Alle modules die momenteel in deze sessie geladen zijn
Get-Module

# Alle modules die op het systeem beschikbaar zijn
Get-Module -ListAvailable

# Zien welke cmdlets in een specifieke module zitten
Get-Command -Module Microsoft.PowerShell.Archive

# Bekijken in welke mappen PowerShell naar modules zoekt
$env:PSModulePath -split [System.IO.Path]::PathSeparator
```

Wil je een module expliciet laden (bijvoorbeeld een specifieke versie, of na het bewerken van een eigen `.psm1`-bestand), gebruik dan `Import-Module`:

```powershell safe
Import-Module -Name Microsoft.PowerShell.Utility -Force
```

## Modules zoeken, installeren en onderhouden via PSGallery

De **PowerShell Gallery** (`https://www.powershellgallery.com`) is de centrale openbare repository voor PowerShell-modules. Omdat iedereen daar pakketten kan publiceren, markeert PowerShell `PSGallery` standaard als *Untrusted* en vraagt om bevestiging bij installatie.

### Installeren met PowerShellGet (standaard in Windows PowerShell 5.1 en 7)

Gebruik `-Scope CurrentUser` wanneer je geen lokale administratorrechten hebt of de module alleen voor jouw eigen beheeraccount nodig is. Gebruik `-Scope AllUsers` (als administrator) alleen wanneer alle gebruikers of geplande taken op de machine de module nodig hebben.

```powershell safe
# Zoeken in de PowerShell Gallery zonder iets te installeren
Find-Module -Name 'Microsoft.PowerShell.SecretManagement'

# Bekijken welke repositories geconfigureerd zijn
Get-PSRepository
```

```powershell change
# Module installeren voor de huidige gebruiker (geen admin nodig)
Install-Module -Name 'Microsoft.PowerShell.SecretManagement' -Scope CurrentUser

# Geinstalleerde modules vanuit PSGallery bekijken en bijwerken
Get-InstalledModule
Update-Module -Name 'Microsoft.PowerShell.SecretManagement'
```

Voor installatie voor alle gebruikers (systeembreed in `Program Files`) zijn administratorrechten vereist:

```powershell change admin
Install-Module -Name 'Microsoft.PowerShell.SecretManagement' -Scope AllUsers
```

### Offline installeren op geïsoleerde servers (`Save-Module`)

Productieservers hebben vaak geen directe internettoegang. Download de module dan eerst op een beheerwerkstation met `Save-Module` en kopieer de map naar een pad in `$env:PSModulePath` op de server (bijvoorbeeld `C:\Program Files\WindowsPowerShell\Modules` of `C:\Program Files\PowerShell\Modules`):

```powershell change
Save-Module -Name 'Microsoft.PowerShell.SecretManagement' -Path 'C:\Beheer\OfflineModules'
```

### Opvolger: Microsoft.PowerShell.PSResourceGet

In nieuwere PowerShell 7-versies is `Microsoft.PowerShell.PSResourceGet` de snellere opvolger van `PowerShellGet v2` met commando's als `Find-PSResource`, `Install-PSResource`, `Update-PSResource` en `Get-InstalledPSResource`.

```powershell safe
Find-PSResource -Name 'Microsoft.PowerShell.SecretManagement'
```

```powershell change
Install-PSResource -Name 'Microsoft.PowerShell.SecretManagement' -Scope CurrentUser
```

> [!VERIFIEER] `Microsoft.PowerShell.PSResourceGet` wordt standaard meegeleverd vanaf PowerShell 7.4 en is optioneel te installeren op oudere versies (inclusief Windows PowerShell 5.1). Controleer op jouw werkstation met `Get-Module -ListAvailable Microsoft.PowerShell.PSResourceGet` of deze module aanwezig is.

> [!LET OP] Controleer bij onbekende modules uit de PowerShell Gallery altijd eerst de uitgever (`Author`), het aantal downloads en de broncode voordat je installeert. Zet `PSGallery` liever niet blindelings op `Trusted` als je niet zeker weet dat alleen gecontroleerde modules worden geïnstalleerd.

## Het PowerShell-profiel ($PROFILE)

Het PowerShell-profiel is een `.ps1`-script dat automatisch draait wanneer je een nieuwe PowerShell-sessie opent. Er bestaan vier profielniveaus, die in onderstaande volgorde worden geladen als ze bestaan:

| Eigenschap op `$PROFILE` | Geldt voor | Admin nodig om te bewerken? |
| --- | --- | --- |
| `AllUsersAllHosts` | Alle gebruikers, alle hosts (console, VS Code) | Ja |
| `AllUsersCurrentHost` | Alle gebruikers, alleen de huidige host | Ja |
| `CurrentUserAllHosts` | Alleen jouw account, alle hosts | Nee |
| `CurrentUserCurrentHost` | Alleen jouw account, alleen de huidige host (standaard `$PROFILE`) | Nee |

Bekijk alle vier paden en controleer of jouw profielbestand al bestaat:

```powershell safe
$PROFILE | Format-List -Force
Test-Path -Path $PROFILE
```

Maak het profielbestand aan als het nog niet bestaat en open het in een editor:

```powershell change
if (-not (Test-Path -Path $PROFILE)) {
    New-Item -Path $PROFILE -ItemType File -Force
}
notepad $PROFILE
```

### Praktisch voorbeeld voor een beheerprofiel

Houd je profiel licht en snel. Vermijd zware `Import-Module`-regels bij opstarten zodat je terminal binnen een seconde klaar is:

```powershell change
# Voorbeeldinhoud van $PROFILE (CurrentUserCurrentHost)
# Toon [ADMIN] in de prompt wanneer PowerShell verhoogd draait
function prompt {
    $isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
        [Security.Principal.WindowsBuiltInRole]::Administrator
    )
    $prefix = if ($isAdmin) { '[ADMIN] ' } else { '' }
    "$prefix$($executionContext.SessionState.Path.CurrentLocation)> "
}

# Snelle helper om eigen beheermap te openen
function Set-BeheerMap {
    Set-Location -Path 'C:\Beheer\Scripts'
}
Set-Alias -Name 'beheer' -Value 'Set-BeheerMap'
```

Na het opslaan laad je het profiel direct opnieuw in de lopende sessie met dot-sourcing:

```powershell safe
. $PROFILE
```

Start voor het testen van scripts en bij geplande taken altijd zonder profiel (`-NoProfile`), zodat je zeker weet dat je script niet stiekem afhankelijk is van functies of aliassen uit jouw persoonlijke `$PROFILE`:

```powershell safe
pwsh -NoProfile -File 'C:\Beheer\Scripts\controle.ps1'
```

## Voorbeelduitvoer

Voorbeelduitvoer van `$PROFILE | Format-List -Force` op PowerShell 7 op Windows:

```text output
AllUsersAllHosts       : C:\Program Files\PowerShell\7\profile.ps1
AllUsersCurrentHost    : C:\Program Files\PowerShell\7\Microsoft.PowerShell_profile.ps1
CurrentUserAllHosts    : C:\Users\beheerder\Documents\PowerShell\profile.ps1
CurrentUserCurrentHost : C:\Users\beheerder\Documents\PowerShell\Microsoft.PowerShell_profile.ps1
Length                 : 71
```

Voorbeelduitvoer van `Find-Module -Name 'Microsoft.PowerShell.SecretManagement'`:

```text output
Version              Name                                Repository           Description
-------              ----                                ----------           -----------
1.1.2                Microsoft.PowerShell.SecretManag... PSGallery            This module provides a convenient way for a user to store and retrieve secrets...
```

## Veelvoorkomende fouten

- **`Unable to resolve package source` of TLS-fout in Windows PowerShell 5.1.** De PowerShell Gallery vereist TLS 1.2, terwijl Windows PowerShell 5.1 op oudere configuraties nog TLS 1.0 kan proberen. Stel voor de sessie TLS 1.2 in met `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12` en installeer zo nodig de NuGet-provider met `Install-PackageProvider -Name NuGet -MinimumVersion 2.8.5.201 -Scope CurrentUser -Force`.
- **`PSSecurityException` bij het openen van PowerShell na het aanmaken van `$PROFILE`.** De `ExecutionPolicy` staat nog op `Restricted` (standaard op Windows-clients). Gebruik `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` zodat lokale, zelfgemaakte scripts mogen draaien.
- **Profiel werkt in Windows PowerShell 5.1 maar niet in PowerShell 7 (of andersom).** Beide versies hebben een eigen profielmap (`Documents\WindowsPowerShell` versus `Documents\PowerShell`) en deels eigen modulepaden.
- **Oude moduleversie blijft aanwezig naast de nieuwe.** `Update-Module` verwijdert oude versies niet automatisch. Gebruik `Get-Module -ListAvailable -Name ModuleNaam` om dubbele versies te zien en verwijder oude versies zo nodig met `Uninstall-Module -Name ModuleNaam -RequiredVersion 1.0.0`.
- **Script werkt bij jou wel, maar faalt bij een collega of geplande taak.** Controleer of het script zonder jouw profiel werkt (`pwsh -NoProfile`) en voeg bovenin het script `#Requires -Modules ModuleNaam` toe om afhankelijkheden expliciet te maken.

## Controle achteraf

1. Controleer met `Get-InstalledModule` (of `Get-InstalledPSResource`) dat de gewenste module en versie juist zijn geïnstalleerd.
2. Open een nieuwe PowerShell-terminal en controleer of `$PROFILE` zonder foutmeldingen laadt.
3. Test een beheerscript dat de nieuwe module gebruikt met `pwsh -NoProfile -File controle.ps1` (of `powershell -NoProfile -File controle.ps1` in versie 5.1).

---
id: powershell-csv-json-xml-verwerken
title: CSV, JSON en XML verwerken in PowerShell
category: automatisering
subcategory: PowerShell
description: Gestructureerde gegevens inlezen, aanpassen en exporteren in PowerShell met Import-Csv, Export-Csv, ConvertFrom-Json, ConvertTo-Json, [xml] en Select-Xml, inclusief scheidingstekens, codering en geneste diepte.
kind: reference
platform: Windows 10/11, Windows Server, Linux, macOS (PowerShell 5.1 / 7+)
difficulty: gemiddeld
tech: [PowerShell, CSV, JSON, XML]
tags: [powershell, csv, json, xml, Import-Csv, Export-Csv, ConvertFrom-Csv, ConvertTo-Csv, ConvertFrom-Json, ConvertTo-Json, Select-Xml, Clixml, Export-Clixml, Import-Clixml, Delimiter, Encoding, UTF8, Depth, XPath, NoTypeInformation, dataverwerking, bestanden parsen]
wp: [P2-K1-W2, B1-K2-W2, B1-K3-W2]
related: [powershell-pipeline-objects-select-where, powershell-gebruikers-uit-csv, powershell-rest-json, powershell-cim-wmi-systeeminventaris, python-systeembeheer]
status: official
errorcodes: []
source: Microsoft Learn - Import-Csv | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-csv | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - ConvertTo-Json | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/convertto-json | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Select-Xml | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/select-xml | official | niet live gecontroleerd (2026-12)
---
## Doel

In IT-beheer wissel je continu gegevens uit tussen systemen: HR levert een gebruikerslijst als **CSV**, een cloud-API of modern configuratiebestand gebruikt **JSON**, en Windows-onderdelen zoals IIS (`web.config`), Task Scheduler en Group Policy-rapporten gebruiken **XML**. PowerShell kan al deze formaten direct omzetten in objecten waarmee je kunt filteren, aanpassen en rapporteren.

## Wanneer kies je welk formaat?

| Formaat | Structuur | Typisch gebruik in beheer | Belangrijkste cmdlets |
| --- | --- | --- | --- |
| **CSV** | Platte tabel (rijen en kolommen) | Gebruikerslijsten, CMDB-exports, rapporten voor Excel | `Import-Csv`, `Export-Csv` |
| **JSON** | Hiërarchisch (geneste objecten en lijsten) | REST-API's, app-configuraties, moderne logbestanden | `ConvertFrom-Json`, `ConvertTo-Json` |
| **XML** | Hiërarchisch met tags en attributen | IIS `web.config`, GPO-rapporten, Unattend.xml, taakexports | `[xml]`, `Select-Xml` |
| **CLIXML** | PowerShell-specifieke XML | Objecten met behoud van exacte .NET-types bewaren tussen sessies | `Export-Clixml`, `Import-Clixml` |

## CSV inlezen, filteren en exporteren

Met `Import-Csv` wordt elke regel een object met eigenschappen die overeenkomen met de kolomkoppen op de eerste regel. Let in Nederland altijd op het **scheidingsteken** (`;` in plaats van `,` bij Nederlandstalige Excel-bestanden) en de **tekencodering** (`UTF8`).

```powershell safe
# CSV met puntkomma inlezen en filteren
$servers = Import-Csv -Path 'C:\Beheer\servers.csv' -Delimiter ';' -Encoding UTF8

# Let op: alle waarden uit CSV zijn standaard tekst (String).
# Zet getallen expliciet om met [int] voor een juiste vergelijking.
$zwareServers = $servers | Where-Object { [int]$_.RamGB -ge 16 -and $_.Omgeving -eq 'Productie' }
$zwareServers | Select-Object -Property Hostnaam, IP, RamGB
```

Gegevens terugschrijven naar een nieuwe CSV of regels toevoegen aan een bestaand rapport:

```powershell change
# Exporteren met puntkomma voor directe weergave in Nederlands Excel
$zwareServers | Export-Csv -Path 'C:\Beheer\productie-servers.csv' -Delimiter ';' -NoTypeInformation -Encoding UTF8

# Een extra rij toevoegen aan een bestaand CSV-bestand
[PSCustomObject]@{
    Hostnaam = 'SRV-APP02'
    IP       = '10.10.20.12'
    RamGB    = 32
    Omgeving = 'Productie'
} | Export-Csv -Path 'C:\Beheer\productie-servers.csv' -Delimiter ';' -NoTypeInformation -Append -Encoding UTF8
```

> [!INFO] In Windows PowerShell 5.1 is `-NoTypeInformation` verplicht om de ongewenste regel `#TYPE ...` bovenin het CSV-bestand weg te laten, en schrijft `-Encoding UTF8` standaard met BOM. In PowerShell 7 is `-NoTypeInformation` standaard actief en is UTF-8 zonder BOM de standaard; gebruik in PowerShell 7 `-Encoding utf8BOM` als Excel op Windows accenten zoals `é` of `ë` anders verkeerd toont.

## JSON inlezen, aanpassen en opslaan

Voor REST-API-aanroepen met `Invoke-RestMethod` zie je het aparte artikel over REST-API en JSON. Voor lokale configuratiebestanden lees je JSON altijd in met `Get-Content -Raw`, zodat het hele bestand als een enkele string naar `ConvertFrom-Json` gaat.

Voorbeeld van `C:\Beheer\config.json`:

```json safe
{
  "domein": "voorbeeld.local",
  "onderhoudsvenster": {
    "dag": "zondag",
    "start": "02:00"
  },
  "servers": [
    { "naam": "SRV-APP01", "ip": "10.10.20.11", "poorten": [80, 443] },
    { "naam": "SRV-WEB01", "ip": "10.10.20.10", "poorten": [443] }
  ]
}
```

Lezen, een geneste waarde wijzigen en met voldoende `-Depth` opslaan:

```powershell change
$pad = 'C:\Beheer\config.json'
$config = Get-Content -Path $pad -Raw -Encoding UTF8 | ConvertFrom-Json

# Geneste eigenschap aanpassen
$config.onderhoudsvenster.start = '03:00'

# Nieuwe server toevoegen aan de array
$config.servers += [PSCustomObject]@{
    naam    = 'SRV-DB01'
    ip      = '10.10.20.20'
    poorten = @(1433)
}

# Altijd -Depth opgeven (standaard is slechts 2!)
$config | ConvertTo-Json -Depth 5 | Set-Content -Path $pad -Encoding UTF8
```

Gebruik je in PowerShell 7 een lijst met maar één item die in JSON toch een array `[...]` moet blijven, voeg dan `-AsArray` toe aan `ConvertTo-Json` (in PowerShell 5.1 verpak je het object in `ConvertTo-Json -InputObject @($item)`).

## XML uitlezen en aanpassen met [xml] en Select-Xml

XML-bestanden kun je direct casten naar `[xml]` (`System.Xml.XmlDocument`). Daarna navigeer je met gewone puntnotatie door de elementen en attributen, of zoek je gericht met **XPath** via `Select-Xml`.

Voorbeeld van `C:\Beheer\inventaris.xml`:

```text safe
<Omgeving naam="Contoso">
  <Servers>
    <Server naam="SRV-DC01" omgeving="productie" status="actief">
      <IP>10.10.10.10</IP>
      <Rol>Domain Controller</Rol>
    </Server>
    <Server naam="SRV-TEST01" omgeving="test" status="onderhoud">
      <IP>10.10.30.15</IP>
      <Rol>Applicatieserver</Rol>
    </Server>
  </Servers>
</Omgeving>
```

Uitlezen via puntnotatie en met `Select-Xml` (XPath):

```powershell safe
# Hele XML-bestand laden als XmlDocument
[xml]$xml = Get-Content -Path 'C:\Beheer\inventaris.xml' -Raw -Encoding UTF8

# Navigeren via puntnotatie
$xml.Omgeving.Servers.Server | Select-Object -Property naam, omgeving, status, IP, Rol

# Gericht filteren met XPath
Select-Xml -Path 'C:\Beheer\inventaris.xml' -XPath "//Server[@omgeving='productie']" |
    ForEach-Object { $_.Node } |
    Select-Object -Property naam, IP, Rol
```

Een waarde in het XML-bestand aanpassen en veilig opslaan met een **volledig pad**:

```powershell change
$xmlPad = (Resolve-Path -Path 'C:\Beheer\inventaris.xml').Path
[xml]$xml = Get-Content -Path $xmlPad -Raw -Encoding UTF8

$doel = $xml.SelectSingleNode("//Server[@naam='SRV-TEST01']")
if ($null -ne $doel) {
    $doel.SetAttribute('status', 'actief')
    $xml.Save($xmlPad)
}
```

## Voorbeelduitvoer

Voorbeelduitvoer van het uitlezen van `inventaris.xml` via puntnotatie:

```text output
naam       omgeving  status    IP          Rol
----       --------  ------    --          ---
SRV-DC01   productie actief    10.10.10.10 Domain Controller
SRV-TEST01 test      onderhoud 10.10.30.15 Applicatieserver
```

## Veelvoorkomende fouten

- **CSV-getallen worden als tekst vergeleken.** `"8" -gt "16"` geeft `True` omdat PowerShell alfabetisch vergelijkt op strings. Cast kolommen uit `Import-Csv` altijd expliciet met `[int]`, `[double]` of `[datetime]`.
- **Alle kolommen komen in één kolom terecht.** Het bronbestand gebruikt `;` als scheidingsteken terwijl `Import-Csv` standaard `,` verwacht (of andersom). Controleer de eerste regel met `Get-Content -TotalCount 2` en geef `-Delimiter` mee.
- **Geneste gegevens verdwijnen na `ConvertTo-Json`.** De standaard `-Depth` is `2`; diepere lagen worden dan als tekst zoals `System.Object[]` weggeschreven. Gebruik bij geneste bestanden altijd `-Depth 5` of hoger.
- **`$xml.Save('inventaris.xml')` slaat het bestand op in de verkeerde map.** De .NET-methode `.Save()` gebruikt de werkmap van het proces (vaak `C:\Windows\System32` of je gebruikersmap), niet de huidige PowerShell-locatie. Geef altijd een volledig pad mee via `(Resolve-Path ...).Path`.
- **`Import-Csv` faalt op bestanden zonder kolomkoppen.** Geef zelf kolomnamen op via `-Header 'Hostnaam','IP','Rol'`.

## Controle achteraf

1. Lees een geëxporteerd CSV-bestand direct terug met `Import-Csv -Delimiter ';' | Select-Object -First 3` om te controleren of kolommen en accenten goed zijn opgeslagen.
2. Valideer een aangepast JSON-bestand met `Get-Content -Raw .\config.json | ConvertFrom-Json` (of in PowerShell 7 met `Test-Json`) en controleer of er nergens `System.Object[]` in de tekst staat.
3. Lees een aangepast XML-bestand opnieuw in met `[xml](Get-Content -Raw .\inventaris.xml)` om te verifiëren dat de XML-structuur nog geldig is.

---
id: powershell-cim-wmi-systeeminventaris
title: Systeeminventaris met CIM en WMI in PowerShell (Get-CimInstance)
category: automatisering
subcategory: PowerShell
description: Hardware-, OS-, schijf- en netwerkgegevens lokaal en op afstand opvragen met Get-CimInstance, het verschil tussen CIM en het verouderde WMI begrijpen, en een herbruikbaar inventarisatiescript bouwen.
kind: procedure
platform: Windows 10/11, Windows Server 2016/2019/2022 (PowerShell 5.1 / 7+)
difficulty: gemiddeld
tech: [PowerShell, CIM, WMI, WinRM, Windows]
tags: [powershell, cim, wmi, Get-CimInstance, Get-WmiObject, New-CimSession, Remove-CimSession, Get-CimClass, Win32_OperatingSystem, Win32_ComputerSystem, Win32_BIOS, Win32_LogicalDisk, Win32_Processor, Win32_NetworkAdapterConfiguration, systeeminventaris, hardware inventaris, assetbeheer, WS-Man, DCOM, root/cimv2, WQL]
wp: [P2-K1-W2, B1-K1-W3, B1-K2-W2]
related: [powershell-pipeline-objects-select-where, powershell-csv-json-xml-verwerken, powershell-remoting-invoke-command, serverinventarisatie-sjabloon, systeeminformatie-drivers, cmdb-assetbeheer-onboarding-offboarding]
status: official
errorcodes: [0x80070005, 0x800706BA, Access is denied, WS-Management service cannot process the request]
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Win32 Provider (CIM/WMI-klassen) | https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-provider | official | niet live gecontroleerd (2026-12)
---
## Doel

Voor een CMDB, een serverinventarisatie of troubleshooting op afstand wil je snel uniforme systeeminformatie ophalen: fabrikant, model, serienummer, OS-build, geïnstalleerd geheugen, vrije schijfruimte en het laatste herstartmoment. Via **CIM** (*Common Information Model*) in PowerShell vraag je deze gegevens rechtstreeks op bij Windows, zowel lokaal als op tientallen servers tegelijk.

## CIM versus WMI: waarom Get-CimInstance de standaard is

In oudere scripts zie je vaak `Get-WmiObject`. Microsoft heeft deze cmdlet vervangen door `Get-CimInstance`. Gebruik bij nieuwe scripts altijd de CIM-cmdlets:

| Eigenschap | `Get-WmiObject` (verouderd) | `Get-CimInstance` (standaard) |
| --- | --- | --- |
| **Beschikbaarheid** | Alleen Windows PowerShell 5.1 (verwijderd in PowerShell 7) | Windows PowerShell 5.1 én PowerShell 7+ |
| **Remote protocol** | DCOM / RPC (TCP 135 plus dynamische hoge poorten) | WS-Man / WinRM (TCP 5985 HTTP of 5986 HTTPS) |
| **Firewallvriendelijkheid** | Lastig door dynamische poorten | Eenvoudig (één vaste WinRM-poort) |
| **Herbruikbare sessies** | Nee, elke opdracht opent een nieuwe verbinding | Ja, via `New-CimSession` (ook DCOM-fallback mogelijk) |
| **Datumformaat** | Ruwe WMI-tijdstring (vereist `ConvertToDateTime`) | Direct een echt .NET `[datetime]`-object |

## Veelgebruikte CIM-klassen in `root/cimv2`

De meeste standaard systeemklassen staan in de namespace `root/cimv2` (de standaardnamespace van `Get-CimInstance`):

| CIM-klasse | Wat vraag je op? | Belangrijke eigenschappen |
| --- | --- | --- |
| `Win32_OperatingSystem` | Besturingssysteem en uptime | `Caption`, `Version`, `BuildNumber`, `LastBootUpTime`, `FreePhysicalMemory` |
| `Win32_ComputerSystem` | Hardwaremodel, geheugen en domein | `Name`, `Domain`, `Manufacturer`, `Model`, `TotalPhysicalMemory`, `UserName` |
| `Win32_BIOS` | BIOS-versie en serienummer | `SerialNumber`, `SMBIOSBIOSVersion`, `ReleaseDate` |
| `Win32_LogicalDisk` | Partities en vrije ruimte | `DeviceID`, `VolumeName`, `DriveType`, `Size`, `FreeSpace` |
| `Win32_Processor` | CPU-model en cores | `Name`, `NumberOfCores`, `NumberOfLogicalProcessors` |
| `Win32_NetworkAdapterConfiguration` | IP-, gateway- en MAC-gegevens | `Description`, `IPAddress`, `MACAddress`, `IPEnabled` |
| `Win32_QuickFixEngineering` | Geïnstalleerde Windows-hotfixes | `HotFixID`, `Description`, `InstalledOn` |

Weet je de exacte klassenaam niet meer, zoek dan lokaal met `Get-CimClass`:

```powershell safe
Get-CimClass -ClassName '*Disk*' | Select-Object -Property CimClassName
```

## Lokale en externe query's met `-Filter` en `New-CimSession`

Gebruik `-Filter` om **aan de bron** te filteren (WQL-syntaxis met `=`, `AND` en enkele aanhalingstekens, dus niet `-eq`). Bij `Win32_LogicalDisk` staat `DriveType = 3` voor lokale vaste schijven (zo sla je cd-rom-stations en netwerkkoppelingen over):

```powershell safe
# Lokale hardware- en OS-gegevens bekijken
Get-CimInstance -ClassName Win32_BIOS | Select-Object -Property Manufacturer, SerialNumber, SMBIOSBIOSVersion
Get-CimInstance -ClassName Win32_OperatingSystem | Select-Object -Property CSName, Caption, Version, LastBootUpTime

# Alleen vaste lokale schijven ophalen en vrije ruimte in GB tonen
Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType = 3" |
    Select-Object -Property DeviceID,
        @{ Name = 'GrootteGB'; Expression = { [math]::Round($_.Size / 1GB, 1) } },
        @{ Name = 'VrijGB'; Expression = { [math]::Round($_.FreeSpace / 1GB, 1) } }
```

Wanneer je meerdere klassen op een externe server opvraagt, maak je één keer een sessie met `New-CimSession`. Dat voorkomt herhaaldelijk opbouwen van WinRM-verbindingen. Voor een verouderde server zonder WinRM kun je eventueel terugvallen op DCOM via `New-CimSessionOption`:

```powershell safe
# Meerdere opdrachten over een enkele WinRM-sessie
$sessie = New-CimSession -ComputerName 'SRV-APP01'
Get-CimInstance -CimSession $sessie -ClassName Win32_OperatingSystem
Get-CimInstance -CimSession $sessie -ClassName Win32_BIOS
Remove-CimSession -CimSession $sessie

# Fallback naar DCOM alleen als WinRM niet beschikbaar is op een oudere host
$optie = New-CimSessionOption -Protocol Dcom
$oudeSessie = New-CimSession -ComputerName 'SRV-LEGACY01' -SessionOption $optie
Get-CimInstance -CimSession $oudeSessie -ClassName Win32_OperatingSystem
Remove-CimSession -CimSession $oudeSessie
```

## Praktijkscript: systeeminventaris van servers naar CSV

Onderstaand script inventariseert een lijst servers (met foutafhandeling per host en nette opruiming van CIM-sessies in `finally`) en exporteert het overzicht naar CSV:

```powershell change
$servers = @('SRV-DC01', 'SRV-APP01', 'SRV-WEB01')
$rapport = [System.Collections.Generic.List[object]]::new()

foreach ($hostNaam in $servers) {
    $sessie = $null
    try {
        $sessie = New-CimSession -ComputerName $hostNaam -ErrorAction Stop
        $os     = Get-CimInstance -CimSession $sessie -ClassName Win32_OperatingSystem -ErrorAction Stop
        $cs     = Get-CimInstance -CimSession $sessie -ClassName Win32_ComputerSystem -ErrorAction Stop
        $bios   = Get-CimInstance -CimSession $sessie -ClassName Win32_BIOS -ErrorAction Stop
        $schijf = Get-CimInstance -CimSession $sessie -ClassName Win32_LogicalDisk -Filter "DeviceID = 'C:'" -ErrorAction Stop

        $rapport.Add([PSCustomObject]@{
            Hostnaam       = $cs.Name
            OS             = $os.Caption
            Build          = $os.BuildNumber
            Fabrikant      = $cs.Manufacturer
            Model          = $cs.Model
            Serienummer    = $bios.SerialNumber
            RamGB          = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
            CVrijGB        = if ($schijf) { [math]::Round($schijf.FreeSpace / 1GB, 1) } else { $null }
            LaatsteHerstart = $os.LastBootUpTime
            Status         = 'OK'
        })
    }
    catch {
        $rapport.Add([PSCustomObject]@{
            Hostnaam        = $hostNaam
            OS              = ''
            Build           = ''
            Fabrikant       = ''
            Model           = ''
            Serienummer     = ''
            RamGB           = $null
            CVrijGB         = $null
            LaatsteHerstart = $null
            Status          = "Fout: $($_.Exception.Message)"
        })
    }
    finally {
        if ($null -ne $sessie) {
            Remove-CimSession -CimSession $sessie
        }
    }
}

$rapport | Export-Csv -Path 'C:\Beheer\systeeminventaris.csv' -Delimiter ';' -NoTypeInformation -Encoding UTF8
$rapport | Format-Table -Property Hostnaam, Build, RamGB, CVrijGB, Status -AutoSize
```

> [!WAARSCHUWING] Gebruik **nooit** `Get-CimInstance -ClassName Win32_Product` om geïnstalleerde software te inventariseren. Deze klasse activeert op de achtergrond een MSI-consistentiecontrole (en soms stille herinstallaties) voor elk MSI-pakket op de server, met hoge CPU-belasting en risico op verstoringen als gevolg. Lees voor software-inventarisatie in plaats daarvan de Uninstall-registersleutels (`HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*` en `WOW6432Node`) uit.

## Voorbeelduitvoer

Voorbeelduitvoer van het inventarisatiescript op een fictieve serveromgeving:

```text output
Hostnaam  Build RamGB CVrijGB Status
--------  ----- ----- ------- ------
SRV-DC01  20348  16.0    48.4 OK
SRV-APP01 20348  32.0    21.7 OK
SRV-WEB01                     Fout: WinRM cannot complete the operation.
```

## Veelvoorkomende fouten

- **`Get-WmiObject : The term 'Get-WmiObject' is not recognized`.** Je draait in PowerShell 7+, waarin de oude WMI-cmdlets zijn verwijderd. Vervang door `Get-CimInstance`.
- **`Invalid query` bij `-Filter`.** Je hebt een PowerShell-operator zoals `-eq` gebruikt in plaats van WQL (`=`). Schrijf `-Filter "DriveType = 3"` of `-Filter "DeviceID = 'C:'"`.
- **`Access is denied` (`0x80070005`) bij een externe host.** Je draait niet met een account dat lokale administrator- of WMI/WinRM-leesrechten op het doelsysteem heeft. Geef beheercredentials mee via `New-CimSession -Credential (Get-Credential)` binnen het domein.
- **`WS-Management service cannot process the request` of `0x800706BA` (RPC-server niet beschikbaar).** WinRM staat uit op de doelhost of TCP-poort 5985 wordt door de firewall geblokkeerd. Controleer bereikbaarheid met `Test-WSMan -ComputerName SRV-APP01` en schakel op Windows-clients zo nodig `Enable-PSRemoting` in.
- **Vergeten CIM-sessies op te ruimen.** Openstaande sessies blijven in je PowerShell-sessie hangen. Controleer en ruim op met `Get-CimSession | Remove-CimSession`.

## Controle achteraf

1. Controleer met `Get-CimSession` dat er geen ongebruikte sessies zijn blijven openstaan.
2. Open `C:\Beheer\systeeminventaris.csv` of lees de eerste regels in met `Import-Csv -Delimiter ';' | Format-Table` en controleer op rijen met `Fout:` in de kolom `Status`.
3. Verifieer steekproefsgewijs op één server of de gerapporteerde schijfruimte en build overeenkomen met de werkelijke waarden.

---
id: bash-functies-arrays-getopts
title: Bash voor gevorderden: functies, arrays en opties parsen met getopts
category: automatisering
subcategory: Bash
description: Herbruikbare en nette Linux-beheerscripts schrijven in Bash met functies (local en return), geïndexeerde en associatieve arrays en korte commandoregelopties via getopts.
kind: script
platform: Linux (Debian, Ubuntu, RHEL en vergelijkbaar; Bash 4+)
difficulty: gemiddeld
tech: [Bash, Linux, Scripting]
tags: [bash, functies, function, local, return, arrays, associative array, declare -A, declare -a, getopts, OPTARG, OPTIND, parameters, vlaggen, flags, CLI opties, shift, scripting linux, shellcheck, set -euo pipefail]
wp: [P2-K1-W2, B1-K2-W2]
related: [bash-scriptbasis, bash-tekstverwerking-awk-sed-cut, bash-backup-cron, exitcodes-foutafhandeling, linux-systemd-unit-aanmaken]
status: official
errorcodes: [1, 2, unbound variable, bad array subscript]
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/bash.html | official | niet live gecontroleerd (2026-12)
source: bash(1) man-pagina | https://man7.org/linux/man-pages/man1/bash.1.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Zodra een Bash-script groter wordt dan een paar regels, wordt herhaalde code onoverzichtelijk en foutgevoelig. Met **functies** deel je het script op in testbare blokken, met **arrays** bewaar je lijsten hosts of paden veilig (ook met spaties), en met **`getopts`** geef je jouw script professionele vlaggen zoals `-h`, `-v` en `-t 3` in plaats van kwetsbare positie-argumenten (`$1`, `$2`).

## Wanneer gebruik je dit?

- Je schrijft een Linux-beheerscript dat dezelfde controle of actie op meerdere servers, services of mappen uitvoert.
- Je wilt een script dat collega's veilig met opties (`-h` voor uitleg, `-t` voor timeout, `-v` voor uitgebreide uitvoer) kunnen aanroepen.
- Je wilt sleutel-waardeparen (zoals servicenaam gekoppeld aan TCP-poort) overzichtelijk in het script vastleggen.

## Functies: `local`, `return` en uitvoer scheiden

In Bash zijn variabelen binnen een functie **standaard globaal**. Declareer variabelen binnen een functie daarom altijd met `local`, zodat ze geen variabelen buiten de functie overschrijven.

Belangrijke regels voor functies in Bash:
- `return` geeft **alleen een exitcode** (`0` tot en met `255`) terug, geen tekst. `0` betekent succes; ongelijk aan `0` betekent fout.
- Wil je tekst of een waarde teruggeven, schrijf die naar `stdout` met `printf` en vang die op via commandosubstitutie `$(...)`.
- Schrijf log- of foutmeldingen binnen zo'n functie naar `stderr` (`>&2`), anders komen ze per ongeluk in het teruggegeven resultaat terecht.

```bash safe
log_fout() {
    local bericht="$1"
    printf 'FOUT: %s\n' "$bericht" >&2
}

host_bereikbaar() {
    local host="$1"
    local poort="$2"
    local tijdslimiet="${3:-2}"

    if nc -z -w "$tijdslimiet" "$host" "$poort" >/dev/null 2>&1; then
        return 0
    fi
    return 1
}
```

## Geïndexeerde en associatieve arrays

Bash ondersteunt twee typen arrays. Associatieve arrays (sleutel-waardeparen) vereisen **Bash 4.0 of nieuwer** (standaard aanwezig op moderne Linux-distributies; controleer met `bash --version`).

| Expressie | Betekenis |
| --- | --- |
| `lijst=("a" "b c")` | Geïndexeerde array aanmaken (spaties in elementen blijven behouden) |
| `lijst+=("d")` | Element toevoegen aan het einde van de array |
| `"${lijst[0]}"` | Eerste element uitlezen (index begint bij `0`) |
| `"${lijst[@]}"` | Alle elementen afzonderlijk en veilig gequote (altijd gebruiken in `for`) |
| `${#lijst[@]}` | Aantal elementen in de array |
| `declare -A map=([ssh]=22 [https]=443)` | Associatieve array aanmaken met tekstsleutels |
| `"${!map[@]}"` | Alle sleutels (keys) van een associatieve array |

```bash safe
# Geindexeerde array
servers=("srv-web01.voorbeeld.local" "srv-app01.voorbeeld.local")
servers+=("srv-db01.voorbeeld.local")

printf 'Aantal servers: %d\n' "${#servers[@]}"
for srv in "${servers[@]}"; do
    printf 'Host: %s\n' "$srv"
done

# Associatieve array (Bash 4+)
declare -A dienst_poort=(
    [ssh]=22
    [https]=443
)
for dienst in "${!dienst_poort[@]}"; do
    printf 'Dienst %s gebruikt poort %s\n' "$dienst" "${dienst_poort[$dienst]}"
done
```

## Commandoregelopties parsen met `getopts`

Met het ingebouwde commando `getopts` verwerk je korte vlaggen zoals `-v` of `-t 3`. In de optstring (bijvoorbeeld `":t:vh"`) gelden drie regels:

1. Een dubbele punt `:` **helemaal aan het begin** schakelt automatische foutmeldingen van Bash uit, zodat je zelf nette foutmeldingen kunt tonen via `\?)` en `:)`.
2. Een letter **gevolgd door `:`** (zoals `t:`) verwacht een waarde, die `getopts` in de variabele `$OPTARG` plaatst.
3. Een letter **zonder `:`** (zoals `v` en `h`) is een eenvoudige schakelaar zonder waarde.

Na de `while getopts`-lus schuif je alle verwerkte opties weg met `shift $((OPTIND - 1))`, zodat eventuele overgebleven argumenten (zoals hostnamen) weer netjes in `"$@"` staan.

> [!INFO] Ingebouwde `getopts` ondersteunt alleen korte opties van één letter (`-v`, `-t 3`), geen lange GNU-opties (`--verbose`, `--timeout 3`). Heb je lange opties nodig, bouw dan een eigen `while [[ $# -gt 0 ]]` met `case "$1"` of schrijf het script in Python met `argparse`.

## Praktijkvoorbeeld: poortcontrolescript met opties

Sla onderstaand script op als `check_poorten.sh`. Het gebruikt functies, een geïndexeerde array, een associatieve array en `getopts`. Voor de TCP-test wordt `nc` (`netcat-openbsd`) gebruikt.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

timeout_sec=2
uitgebreid=0

toon_hulp() {
    printf 'Gebruik: %s [-t seconden] [-v] [-h] [host ...]\n' "$0"
    printf '  -t  Timeout per poorttest in seconden (standaard: 2)\n'
    printf '  -v  Uitgebreide uitvoer (ook OK-meldingen)\n'
    printf '  -h  Toon deze hulptekst\n'
}

test_poort() {
    local host="$1"
    local poort="$2"
    nc -z -w "$timeout_sec" "$host" "$poort" >/dev/null 2>&1
}

while getopts ":t:vh" optie; do
    case "$optie" in
        t)
            if [[ ! "$OPTARG" =~ ^[0-9]+$ ]]; then
                printf 'Fout: -t verwacht een geheel getal, kreeg: %s\n' "$OPTARG" >&2
                exit 2
            fi
            timeout_sec="$OPTARG"
            ;;
        v)
            uitgebreid=1
            ;;
        h)
            toon_hulp
            exit 0
            ;;
        :)
            printf 'Fout: optie -%s mist een verplichte waarde.\n' "$OPTARG" >&2
            exit 2
            ;;
        \?)
            printf 'Fout: onbekende optie -%s. Gebruik -h voor hulp.\n' "$OPTARG" >&2
            exit 2
            ;;
    esac
done
shift $((OPTIND - 1))

# Gebruik opgegeven hosts, of val terug op standaardlijst
if [[ $# -gt 0 ]]; then
    servers=("$@")
else
    servers=("srv-web01.voorbeeld.local" "srv-app01.voorbeeld.local")
fi

declare -A poorten=(
    [ssh]=22
    [https]=443
)

fouten=0
for host in "${servers[@]}"; do
    for dienst in "${!poorten[@]}"; do
        poort="${poorten[$dienst]}"
        if test_poort "$host" "$poort"; then
            if [[ "$uitgebreid" -eq 1 ]]; then
                printf '[OK]   %s:%s (%s)\n' "$host" "$poort" "$dienst"
            fi
        else
            printf '[FOUT] %s:%s (%s) niet bereikbaar\n' "$host" "$poort" "$dienst" >&2
            fouten=$((fouten + 1))
        fi
    done
done

if [[ "$fouten" -gt 0 ]]; then
    exit 1
fi
```

Script uitvoerbaar maken en uitvoeren:

```bash change
chmod +x check_poorten.sh
./check_poorten.sh -v -t 3 srv-web01.voorbeeld.local srv-app01.voorbeeld.local
```

> [!VERIFIEER] De opties van `nc` verschillen tussen `netcat-openbsd`, `netcat-traditional` en `ncat` (Nmap). Controleer op jouw distributie met `nc -h` of `-z` en `-w` worden ondersteund.

## Voorbeelduitvoer

Voorbeelduitvoer van `./check_poorten.sh -v -t 2`:

```text output
[OK]   srv-web01.voorbeeld.local:22 (ssh)
[OK]   srv-web01.voorbeeld.local:443 (https)
[OK]   srv-app01.voorbeeld.local:22 (ssh)
[FOUT] srv-app01.voorbeeld.local:443 (https) niet bereikbaar
```

## Veelvoorkomende fouten

- **`local waarde=$(commando)` maskeert fouten onder `set -e`.** De `local`-opdracht zelf slaagt met exitcode `0`, waardoor een fout in `$(commando)` wordt onderdrukt. Splits het op twee regels: eerst `local waarde`, en op de volgende regel `waarde=$(commando)`.
- **`${servers}` gebruiken in plaats van `"${servers[@]}"`.** Zonder `[@]` geeft Bash alleen het eerste element (`index 0`) terug. En zonder dubbele aanhalingstekens worden elementen met spaties in stukken gesplitst.
- **Associatieve array gebruiken zonder `declare -A`.** Zonder `declare -A` ziet Bash de array als een gewone geïndexeerde array en behandelt tekstsleutels als getal `0`, waardoor waarden elkaar stilzwijgend overschrijven.
- **`getopts` binnen een functie aanroepen zonder `local OPTIND=1`.** `OPTIND` blijft na de eerste aanroep op de oude teller staan, waardoor een tweede aanroep van de functie alle opties overslaat.
- **`(( fouten++ ))` onder `set -e`.** Wanneer `fouten` nog `0` is, evalueert `(( fouten++ ))` tot `0` (vals in rekenkundige evaluatie), wat bij `set -e` het hele script direct stopt. Gebruik `fouten=$((fouten + 1))` of `(( ++fouten ))`.

## Controle achteraf

1. Controleer de syntaxis zonder het script te draaien met `bash -n check_poorten.sh`.
2. Analyseer het script op veelvoorkomende shell-valkuilen met `shellcheck check_poorten.sh` (indien geïnstalleerd).
3. Test zowel geldige aanroepen (`-h`, `-v -t 1`) als foutscenario's (ongeldige optie `-x`, missende waarde bij `-t`, niet-bestaande host) en verifieer de exitcode met `echo $?`.

---
id: python-venv-pip-requests-json
title: Python-omgevingen en API's: venv, pip, requirements.txt, requests en JSON
category: automatisering
subcategory: Python
description: Geïsoleerde Python-omgevingen aanmaken met venv, pakketten beheren met pip en requirements.txt, en REST-API's veilig aanroepen en JSON verwerken met de requests-bibliotheek.
kind: procedure
platform: Linux, Windows 10/11, macOS (Python 3.9+)
difficulty: gemiddeld
tech: [Python, venv, pip, REST, JSON]
tags: [python, venv, virtualenv, pip, requirements.txt, pip freeze, pip install, requests, json, rest api, bearer token, timeout, raise_for_status, externally-managed-environment, PEP 668, virtual environment, pakketbeheer python, http, Session]
wp: [P2-K1-W2, B1-K3-W1, B1-K3-W2]
related: [python-systeembeheer, http-statuscodes-rest, powershell-rest-json, git-basis-versiebeheer-scripts, exitcodes-foutafhandeling]
status: official
errorcodes: [externally-managed-environment, ModuleNotFoundError, SSLError, ConnectTimeout, HTTPError]
source: Python Documentation - venv | https://docs.python.org/3/library/venv.html | official | niet live gecontroleerd (2026-12)
source: pip Documentation - User Guide | https://pip.pypa.io/en/stable/user_guide/ | official | niet live gecontroleerd (2026-12)
source: Requests Documentation - Quickstart | https://requests.readthedocs.io/en/latest/user/quickstart/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Zodra je in Python externe bibliotheken zoals `requests` (voor REST-API's) gebruikt, wil je die **niet** globaal in de systeem-Python installeren. Verschillende scripts kunnen namelijk botsende pakketversies nodig hebben, en moderne Linux-distributies zoals Ubuntu 24.04 en Debian 12 blokkeren globale `pip install` standaard (PEP 668) om het besturingssysteem niet te beschadigen. Met **`venv`**, **`pip`** en **`requirements.txt`** houd je elk beheerproject schoon, geïsoleerd en reproduceerbaar.

## Wanneer gebruik je dit?

- Je bouwt een Python-script dat met een externe bibliotheek (zoals `requests`) gegevens ophaalt uit een monitoring-, ticket- of CMDB-API.
- Je wilt jouw script later probleemloos op een andere beheerwerkplek, server of CI-runner kunnen installeren met exact dezelfde pakketversies.
- Je krijgt op Linux de melding `error: externally-managed-environment` bij het uitvoeren van `pip install`.

## Stap 1: Virtuele omgeving (`venv`) aanmaken en activeren

Een virtuele omgeving is een projectgebonden map (meestal `.venv`) met een eigen Python-koppeling en een eigen map voor geïnstalleerde pakketten.

Op **Linux** (installeer op Ubuntu/Debian zo nodig eerst `sudo apt install python3-venv`):

```bash change
mkdir -p ~/projecten/cmdb-sync
cd ~/projecten/cmdb-sync
python3 -m venv .venv
source .venv/bin/activate
```

Op **Windows** (PowerShell):

```powershell change
New-Item -ItemType Directory -Path 'C:\Beheer\cmdb-sync' -Force | Out-Null
Set-Location -Path 'C:\Beheer\cmdb-sync'
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Wanneer de omgeving actief is, verschijnt `(.venv)` voor je prompt. Je verlaat de omgeving later weer met het commando `deactivate`.

> [!LET OP] Voeg `.venv/` altijd toe aan je `.gitignore`. Een virtuele omgeving bevat honderden bestanden en platformspecifieke paden en hoort nooit in Git thuis; in Git bewaar je alleen je eigen code en `requirements.txt`.

## Stap 2: Pakketten beheren met `pip` en `requirements.txt`

Roep `pip` bij voorkeur aan via `python -m pip`. Zo weet je altijd zeker dat je pakketten installeert in de actieve Python-omgeving en niet per ongeluk in een andere installatie op het systeem.

```bash change
# pip binnen de venv bijwerken en requests installeren
python -m pip install --upgrade pip
python -m pip install requests

# Geinstalleerde versies vastleggen voor collega's of servers
python -m pip freeze > requirements.txt
```

Op een andere server of bij een collega maak je opnieuw een `.venv` aan, activeer je die en installeer je alle vereiste pakketten in één stap:

```bash change
python -m pip install -r requirements.txt
```

Inspecteren wat er geïnstalleerd is (alleen lezen):

```bash safe
python -m pip list
python -m pip check
```

## Stap 3: REST-API aanroepen en JSON verwerken met `requests`

De bibliotheek `requests` maakt HTTP-verzoeken overzichtelijker dan de ingebouwde `urllib`. Houd bij elk productiescript vier basisregels aan:

1. **Gebruik een `requests.Session()`** bij meerdere aanroepen naar dezelfde API: dit hergebruikt TCP/TLS-verbindingen en deelt standaardheaders.
2. **Stel altijd een `timeout` in** (bijvoorbeeld `timeout=(5, 15)` voor 5 seconden verbindingstimeout en 15 seconden leestimeout). Zonder timeout kan een script eindeloos blijven hangen.
3. **Roep altijd `resp.raise_for_status()` aan**: `requests` gooit bij HTTP 401, 404 of 500 standaard **geen** exception.
4. **Hardcode nooit tokens of wachtwoorden**: lees ze uit een omgevingsvariabele (`os.environ.get(...)`) of een secrets-kluis.

Sla onderstaand voorbeeld op als `api_inventaris.py`:

```python safe
#!/usr/bin/env python3
"""Haalt actieve servers op uit een fictieve CMDB REST-API en toont een overzicht."""
import json
import os
import sys
import requests

API_BASE = "https://api.voorbeeld.local/v1"


def maak_sessie(token: str) -> requests.Session:
    sessie = requests.Session()
    sessie.headers.update({
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
    })
    return sessie


def haal_servers_op(sessie: requests.Session, omgeving: str) -> list[dict]:
    resp = sessie.get(
        f"{API_BASE}/servers",
        params={"omgeving": omgeving, "status": "actief"},
        timeout=(5, 15),
    )
    resp.raise_for_status()
    return resp.json()


def main() -> int:
    token = os.environ.get("CMDB_API_TOKEN")
    if not token:
        print("Fout: stel omgevingsvariabele CMDB_API_TOKEN in.", file=sys.stderr)
        return 2

    with maak_sessie(token) as sessie:
        try:
            servers = haal_servers_op(sessie, "productie")
        except requests.exceptions.Timeout:
            print("Fout: time-out bij verbinden met de CMDB-API.", file=sys.stderr)
            return 1
        except requests.exceptions.HTTPError as err:
            code = err.response.status_code if err.response is not None else "onbekend"
            print(f"Fout: API gaf HTTP-status {code} terug.", file=sys.stderr)
            return 1
        except requests.exceptions.RequestException as err:
            print(f"Fout: netwerk- of API-probleem: {err}", file=sys.stderr)
            return 1

    print(f"Gevonden productieservers: {len(servers)}")
    for srv in servers:
        print(f"- {srv.get('naam', '?')} ({srv.get('ip', 'geen IP')})")

    # Optioneel lokaal als opgemaakte JSON tonen
    print(json.dumps(servers, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

### Gegevens versturen met `POST` en `json=`

Gebruik bij een `POST`- of `PATCH`-verzoek de parameter `json=` in plaats van handmatig `json.dumps()` in `data=` te zetten. `requests` serialiseert het Python-woordenboek automatisch én voegt de header `Content-Type: application/json` toe:

```python change
nieuwe_melding = {
    "host": "SRV-APP01",
    "ernst": "waarschuwing",
    "omschrijving": "Schijf C: onder 15 procent vrij",
}

resp = sessie.post(
    f"{API_BASE}/incidenten",
    json=nieuwe_melding,
    timeout=(5, 15),
)
resp.raise_for_status()
aangemaakt = resp.json()
print("Ticket aangemaakt met ID:", aangemaakt["id"])
```

## Voorbeelduitvoer

Voorbeelduitvoer van `cat requirements.txt` na het installeren van `requests` (versienummers zijn voorbeelden):

```text output
certifi==2024.8.30
charset-normalizer==3.4.0
idna==3.10
requests==2.32.3
urllib3==2.2.3
```

Voorbeelduitvoer van `CMDB_API_TOKEN="voorbeeld-token" python api_inventaris.py`:

```text output
Gevonden productieservers: 2
- SRV-APP01 (10.10.20.11)
- SRV-WEB01 (10.10.20.10)
[
  {
    "naam": "SRV-APP01",
    "ip": "10.10.20.11",
    "omgeving": "productie"
  },
  {
    "naam": "SRV-WEB01",
    "ip": "10.10.20.10",
    "omgeving": "productie"
  }
]
```

## Veelvoorkomende fouten

- **`error: externally-managed-environment` op Ubuntu 24.04 / Debian 12.** Je probeert `pip install` buiten een virtuele omgeving te draaien. Maak eerst een `.venv` aan en activeer die; gebruik geen `--break-system-packages`.
- **`ensurepip is not available` bij `python3 -m venv .venv`.** Op Debian/Ubuntu staat het `venv`-pakket apart. Installeer eerst `sudo apt install python3-venv`.
- **`ModuleNotFoundError: No module named 'requests'` direct na installatie.** De virtuele omgeving is niet actief of de cronjob/taak roept `/usr/bin/python3` aan in plaats van `/pad/naar/project/.venv/bin/python`. Roep bij cron of Task Scheduler altijd direct het Python-bestand binnen `.venv` aan.
- **`requests` negeert HTTP 401 of 500 en crasht pas bij `resp.json()`.** Zonder `resp.raise_for_status()` probeert je code een HTML-foutpagina als JSON te parsen (`JSONDecodeError`). Roep `raise_for_status()` altijd aan vóór `resp.json()`.
- **`SSLError` bij een interne bedrijfs-API met eigen CA.** Zet in productie nooit `verify=False` (dat schakelt certificaatcontrole volledig uit). Geef in plaats daarvan het pad naar het interne CA-certificaat mee: `verify="/etc/ssl/certs/bedrijfs-ca.pem"`.

## Controle achteraf

1. Controleer welk Python-pad actief is met `which python` (Linux) of `(Get-Command python).Source` (Windows): dit moet naar de map `.venv` wijzen.
2. Draai `python -m pip check` om te controleren dat er geen ontbrekende of botsende afhankelijkheden zijn.
3. Controleer met `git status` dat `.venv/` niet als gewijzigd of untracked in Git verschijnt en dat `requirements.txt` wel is bijgewerkt.

---
id: ci-cd-github-actions-basis
title: CI/CD-basis met GitHub Actions: workflows, triggers, jobs en secrets
category: automatisering
subcategory: CI/CD
description: Automatisch testen, linten en uitrollen van beheerscripts en configuraties met GitHub Actions: het concept van CI/CD, de YAML-opbouw van een workflow, triggers, runners, secrets en foutopsporing.
kind: concept
platform: Platformonafhankelijk (GitHub; Linux-, Windows- en macOS-runners)
difficulty: gemiddeld
tech: [GitHub Actions, CI/CD, Git, YAML]
tags: [ci/cd, ci, cd, github actions, workflow, pipeline, yaml, .github/workflows, trigger, push, pull_request, workflow_dispatch, runner, ubuntu-latest, windows-latest, jobs, steps, actions/checkout, secrets, lint, shellcheck, PSScriptAnalyzer, pytest, continuous integration, continuous deployment]
wp: [P2-K1-W2, B1-K3-W2, P2-K2-W1]
related: [git-basis-versiebeheer-scripts, bash-functies-arrays-getopts, python-venv-pip-requests-json, terraform-iac-concept-basis, otap-straat-ontwikkel-test-acceptatie-productie]
status: official
errorcodes: [Process completed with exit code 1, Resource not accessible by integration]
source: GitHub Docs - Understanding GitHub Actions | https://docs.github.com/en/actions/about-github-actions/understanding-github-actions | official | niet live gecontroleerd (2026-12)
source: GitHub Docs - Workflow syntax for GitHub Actions | https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions | official | niet live gecontroleerd (2026-12)
---
## Doel

Wanneer meerdere beheerders samenwerken in een Git-repository met PowerShell-, Bash-, Python-, Ansible- of Terraform-code, sluipt een typefout of kapotte configuratie er snel in. **CI/CD** (*Continuous Integration / Continuous Delivery of Deployment*) lost dat op door controles en uitrol te automatiseren bij elke wijziging:

- **CI (Continuous Integration)**: elke `push` of `pull_request` triggert automatisch syntaxcontroles, linters (`shellcheck`, `PSScriptAnalyzer`, `terraform validate`) en geautomatiseerde tests (`pytest`, `Pester`). Fouten worden gevonden vóórdat code naar `main` gaat.
- **CD (Continuous Delivery / Deployment)**: geslaagde wijzigingen worden automatisch klaargezet voor uitrol (Delivery, met handmatige goedkeuring) of direct uitgerold naar een test- of productieomgeving (Deployment).

**GitHub Actions** is het ingebouwde CI/CD-platform van GitHub. Workflows leg je als YAML-bestanden vast in de map `.github/workflows/` binnen je repository.

## Kernbegrippen in GitHub Actions

| Begrip | Betekenis |
| --- | --- |
| **Workflow** | Een YAML-bestand in `.github/workflows/` (bijv. `ci-scripts.yml`) dat een geautomatiseerd proces beschrijft |
| **Event / Trigger (`on:`)** | De gebeurtenis die de workflow start, zoals `push`, `pull_request`, `schedule` (cron) of `workflow_dispatch` (handmatig) |
| **Runner (`runs-on:`)** | De virtuele machine waarop een job draait, bijvoorbeeld `ubuntu-latest`, `windows-latest` of een eigen *self-hosted runner* |
| **Job** | Een reeks stappen op één schone runner. Meerdere jobs draaien standaard **parallel**, tenzij je `needs:` gebruikt |
| **Step** | Eén losse stap binnen een job: een shellcommando (`run:`) of een herbruikbare actie (`uses:`) |
| **Action** | Herbruikbare bouwsteen van GitHub of derden, zoals `actions/checkout` om je repository op de runner te laden |
| **Secret** | Versleutelde waarde in de GitHub-instellingen (zoals een API-token of SSH-sleutel), op te vragen via `${{ secrets.NAAM }}` |

## Opbouw van een basisworkflow voor beheerscripts

Sla onderstaand voorbeeld op als `.github/workflows/ci-scripts.yml`. De workflow start automatisch bij een `push` of `pull_request` op `main`, en kan ook handmatig worden gestart via het tabblad *Actions* (`workflow_dispatch`). De jobs `lint-bash` en `test-python` draaien parallel; de samenvattende job `samenvatting` wacht tot beide geslaagd zijn via `needs:`.

```yaml safe
name: Controle beheerscripts

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  lint-bash:
    name: Bash syntax en ShellCheck
    runs-on: ubuntu-latest
    steps:
      - name: Repository ophalen
        uses: actions/checkout@v4

      - name: Bash-syntaxis en ShellCheck uitvoeren
        run: |
          shopt -s nullglob
          for script in scripts/*.sh; do
            bash -n "$script"
            shellcheck "$script"
          done

  test-python:
    name: Python-tests uitvoeren
    runs-on: ubuntu-latest
    steps:
      - name: Repository ophalen
        uses: actions/checkout@v4

      - name: Python installeren
        uses: actions/setup-python@v5
        with:
          python-version: "3.12"
          cache: "pip"

      - name: Afhankelijkheden installeren en testen
        run: |
          python -m pip install --upgrade pip
          if [ -f requirements.txt ]; then
            python -m pip install -r requirements.txt
          fi
          python -m pip install pytest
          pytest -q

  samenvatting:
    name: Kwaliteitspoort
    needs: [ lint-bash, test-python ]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Status melden
        run: echo "Alle lint- en testcontroles op main zijn geslaagd."
```

> [!VERIFIEER] Controleer in de GitHub-documentatie of de gebruikte major-versies (`actions/checkout@v4`, `actions/setup-python@v5`) en het `ubuntu-latest`-image (inclusief of `shellcheck` nog voorgeïnstalleerd staat) nog actueel zijn voor jouw repository. Voor extra veiligheid pinnen veel organisaties externe actions op een volledige Git commit-SHA.

## Veilig omgaan met secrets en permissies

CI/CD-pipelines hebben vaak toegang tot test- of productieomgevingen en zijn daardoor een belangrijk aandachtspunt voor beveiliging:

- **Beperk `permissions:` expliciet.** Stel bovenaan de workflow `permissions: contents: read` in volgens *least privilege* en geef alleen specifieke jobs extra schrijfrechten als dat echt nodig is.
- **Sla nooit wachtwoorden of tokens op in YAML.** Voeg geheimen toe onder *Settings -> Secrets and variables -> Actions*.
- **Geef secrets door via `env:`**, niet door `${{ secrets.API_TOKEN }}` direct midden in een lang shellcommando te plakken. GitHub maskeert bekende secrets automatisch in de logboeken (`***`), maar via omgevingsvariabelen verklein je ook de kans op shell-injectie.

```yaml safe
      - name: Controle tegen staging-API uitvoeren
        env:
          CMDB_API_TOKEN: ${{ secrets.CMDB_API_TOKEN }}
        run: |
          python scripts/api_inventaris.py
```

> [!WAARSCHUWING] Wees voorzichtig met `pull_request`-workflows op openbare repositories: standaard krijgen pull requests vanuit forks geen toegang tot repository-secrets. Gebruik nooit lichtvaardig `pull_request_target` met uitvoerbare code uit een onvertrouwde fork.

## Lokaal testen voordat je pusht

Voorkom dat je Git-historie vol komt te staan met proefcommits (`fix yaml`, `try again`). Draai de onderliggende controles altijd eerst lokaal in je terminal:

```bash safe
bash -n scripts/check_poorten.sh
shellcheck scripts/check_poorten.sh
pytest -q
```

## Voorbeelduitvoer

Voorbeelduitvoer in het GitHub Actions-logboek wanneer een Bash-script een fout bevat tijdens de stap `Bash-syntaxis en ShellCheck uitvoeren`:

```text output
Run shopt -s nullglob
  for script in scripts/*.sh; do
    bash -n "$script"
    shellcheck "$script"
  done
In scripts/check_poorten.sh line 14:
    nc -z -w $timeout_sec $host $poort
             ^----------^ SC2086 (info): Double quote to prevent globbing and word splitting.
Error: Process completed with exit code 1.
```

De job `lint-bash` wordt rood gemarkeerd, de vervolgjob `samenvatting` wordt overgeslagen en de pull request toont direct welke regel verbeterd moet worden.

## Veelvoorkomende fouten

- **Workflow start helemaal niet.** Controleer het exacte pad: het moet `.github/workflows/` zijn (meervoud) met de extensie `.yml` of `.yaml`, en de branchnaam onder `branches:` moet exact overeenkomen (`main` versus `master`).
- **Bestanden uit je repository zijn niet te vinden op de runner.** Je bent de stap `uses: actions/checkout@v4` vergeten. Zonder checkout start de runner met een lege werkmap.
- **Bestanden delen tussen twee jobs lukt niet.** Elke job draait op een volledig eigen, nieuwe virtuele machine. Combineer afhankelijke stappen in één job of wissel bestanden uit met `actions/upload-artifact` en `actions/download-artifact`.
- **YAML-syntaxfout door verkeerde inspringing.** Gebruik altijd 2 spaties per niveau en nooit tabs. Let erop dat `name`, `uses` en `run` binnen een step op dezelfde kolom onder `- ` staan.
- **`Resource not accessible by integration`.** De `GITHUB_TOKEN` heeft door `permissions: contents: read` geen schrijfrechten voor een actie (bijvoorbeeld het aanmaken van een release of PR-commentaar). Ken gericht alleen het benodigde recht toe op jobniveau.

## Controle achteraf

1. Open het tabblad **Actions** in GitHub na je push en controleer dat elke job groen eindigt en daadwerkelijk jouw bestanden heeft gecontroleerd (niet stilzwijgend 0 bestanden).
2. Test een branch of pull request met een opzettelijke fout (bijvoorbeeld een syntaxfout in een testscript) om te verifiëren dat de pipeline daadwerkelijk rood wordt.
3. Stel onder *Settings -> Branches* (of *Rulesets*) een regel op `main` in die vereist dat de CI-checks slagen voordat een pull request mag worden gemerged.

---
id: terraform-iac-concept-basis
title: Infrastructure as Code (IaC) met Terraform: concept, HCL-basis en state
category: automatisering
subcategory: Infrastructure as Code
description: Infrastructuur reproduceerbaar beschrijven en uitrollen met Terraform: het verschil met Ansible, de kernworkflow (init, plan, apply, destroy), basisopbouw in HCL en veilig beheer van de state-file.
kind: concept
platform: Platformonafhankelijk (Windows, Linux, macOS; cloud en on-premises providers)
difficulty: gemiddeld
tech: [Terraform, IaC, HCL, Cloud]
tags: [terraform, iac, infrastructure as code, hcl, provider, resource, variable, output, state, terraform.tfstate, remote state, state locking, terraform init, terraform plan, terraform apply, terraform destroy, terraform fmt, terraform validate, drift, declaratief, opentofu, provisioning]
wp: [P2-K1-W2, P2-K1-W1, B1-K2-W1]
related: [ansible-concept-playbook, git-basis-versiebeheer-scripts, ci-cd-github-actions-basis, azure-basisbegrippen-resourcegroepen-vm, cloudmodellen-iaas-paas-saas-hybride]
status: official
errorcodes: [Error acquiring the state lock, Reference to undeclared input variable]
source: HashiCorp Developer - What is Terraform? | https://developer.hashicorp.com/terraform/intro | official | niet live gecontroleerd (2026-12)
source: HashiCorp Developer - Terraform CLI Commands | https://developer.hashicorp.com/terraform/cli/commands | official | niet live gecontroleerd (2026-12)
source: HashiCorp Developer - Terraform State | https://developer.hashicorp.com/terraform/language/state | official | niet live gecontroleerd (2026-12)
---
## Doel

Het handmatig aanklikken van resourcegroepen, virtuele netwerken, firewallregels en VM's in een cloudportal of hypervisor werkt voor één proefserver, maar leidt al snel tot verschillen tussen test en productie (*configuration drift*) en ontbrekende documentatie. Met **Infrastructure as Code (IaC)** beschrijf je de volledige gewenste infrastructuur in leesbare configuratiebestanden onder Git-versiebeheer.

**Terraform** is een veelgebruikte declaratieve IaC-tool: je beschrijft **wat** er moet bestaan (in de taal **HCL**, *HashiCorp Configuration Language*), en Terraform berekent zelf welke API-aanroepen nodig zijn om die eindstaat te bereiken via een **provider** (zoals Azure, AWS, VMware vSphere, Proxmox of lokale resources).

## Terraform versus Ansible

In moderne infrastructuren vullen Terraform en Ansible elkaar aan in plaats van elkaar te vervangen:

| Aspect | Terraform | Ansible |
| --- | --- | --- |
| **Hoofdtaak** | **Provisioning**: infrastructuur aanmaken, wijzigen en verwijderen (VM's, VNet's, subnets, opslag, DNS-zones) | **Configuratiebeheer**: het besturingssysteem *binnen* servers inrichten (pakketten, gebruikers, services, bestanden) |
| **State-beheer** | Houdt expliciet een **state-file** (`terraform.tfstate`) bij | Geen state-file; controleert bij elke run live op de doelserver |
| **Taal** | HCL (`.tf`-bestanden) | YAML (`.yml`-playbooks) |
| **Typische combinatie** | Rolt eerst VM's en netwerk uit | Configureert daarna automatisch de applicaties op die VM's |

> [!VERIFIEER] HashiCorp heeft de licentie van Terraform in 2023 gewijzigd naar de Business Source License (BSL 1.1). Daardoor is ook de open-source fork **OpenTofu** (`tofu`) ontstaan, die grotendeels compatibel is met HCL-bestanden en Terraform-commando's. Controleer per organisatie welk licentiemodel en welke binary (`terraform` of `tofu`) wordt gebruikt.

## Kernblokken in HCL en bestandsindeling

Terraform leest automatisch alle `.tf`-bestanden in de huidige map samen als één geheel. Voor overzicht splitsen teams de configuratie meestal op in vaste bestanden (`versions.tf`, `main.tf`, `variables.tf`, `outputs.tf` en `terraform.tfvars`):

| HCL-blok | Functie |
| --- | --- |
| `terraform {}` | Minimale Terraform-versie, benodigde providers (`required_providers`) en eventuele remote state-backend |
| `provider "..." {}` | Verbindingsinstellingen voor het doelplatform (bijv. `azurerm`, `aws`, `local`) |
| `resource "<type>" "<naam>" {}` | Een infrastructuuronderdeel dat Terraform beheert (aanmaakt, bijwerkt en verwijdert) |
| `data "<type>" "<naam>" {}` | Leest een bestaand onderdeel uit dat buiten deze configuratie is gemaakt (alleen lezen) |
| `variable "..." {}` | Invoerparameter zodat dezelfde code herbruikbaar is voor test, acceptatie en productie |
| `output "..." {}` | Waarde die na `apply` wordt getoond (bijv. toegewezen IP-adres of naam) |

### Veilig lokaal oefenvoorbeeld (zonder cloudaccount)

Net zoals oefenen in een test-VM kun je de volledige Terraform-workflow veilig en gratis lokaal oefenen met de officiële `local`-provider, die alleen een tekstbestand aanmaakt. Sla dit op als `main.tf` in een lege map:

```text safe
terraform {
  required_version = ">= 1.5.0"

  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

variable "omgeving" {
  type        = string
  description = "Naam van de OTAP-omgeving"
  default     = "test"
}

resource "local_file" "server_manifest" {
  filename = "${path.module}/manifest-${var.omgeving}.txt"
  content  = "Omgeving: ${var.omgeving}\nBeheerhost: SRV-APP01.voorbeeld.local\nSubnet: 10.10.20.0/24\n"
}

output "manifest_pad" {
  description = "Pad naar het gegenereerde manifestbestand"
  value       = local_file.server_manifest.filename
}
```

### Conceptueel voorbeeld voor Microsoft Azure

In een echte cloudomgeving ziet de opbouw er identiek uit, maar kies je een cloudprovider zoals `azurerm` (aanmelden verloopt buiten het `.tf`-bestand om, bijvoorbeeld via `az login` of een Service Principal):

```text safe
terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
}

resource "azurerm_resource_group" "oefen" {
  name     = "rg-oefen-weu"
  location = "westeurope"
  tags = {
    omgeving = "test"
    beheer   = "terraform"
  }
}
```

> [!VERIFIEER] Controleer de meest recente stabiele provider-versies (`hashicorp/local`, `hashicorp/azurerm`) in de Terraform Registry voordat je een nieuw project start; nieuwe major-versies kunnen verplichte attributen wijzigen.

## De Terraform-workflow: init, validate, plan, apply en destroy

Elke wijziging doorloopt dezelfde voorspelbare stappen:

1. **Opmaak en initialisatie**: maak code netjes op en download de benodigde providers naar de lokale map `.terraform/`.

```bash change
terraform fmt
terraform init
```

2. **Valideren en plannen (alleen lezen)**: controleer de syntaxis en bekijk exact welke wijzigingen Terraform wil doorvoeren. Met `-out=tfplan` leg je het bekeken plan vast zodat `apply` exact dat plan uitvoert.

```bash safe
terraform validate
terraform plan -out=tfplan
```

Let in de uitvoer van `terraform plan` scherp op de actiesymbolen:
- `+` (*create*): nieuwe resource wordt aangemaakt.
- `~` (*update in-place*): bestaande resource wordt aangepast zonder vervanging.
- `-` (*destroy*): resource wordt verwijderd.
- `-/+` (*destroy and then create replacement*): resource wordt **eerst verwijderd en daarna opnieuw aangemaakt**. Controleer dit altijd extra goed bij databases, schijven en publieke IP-adressen om dataverlies of downtime te voorkomen.

3. **Uitvoeren en inspecteren**: pas het vastgelegde plan toe en bekijk de outputs of beheerde resources.

```bash change
terraform apply tfplan
```

```bash safe
terraform output
terraform state list
```

4. **Opruimen (destructief)**: verwijder alle door deze configuratie beheerde resources (bijvoorbeeld na afloop van een testlab).

```bash danger
terraform destroy
```

## De state-file (`terraform.tfstate`) en werken in een team

Terraform bewaart in **`terraform.tfstate`** welke echte resources bij jouw HCL-code horen en wat hun laatst bekende eigenschappen zijn. Zonder state weet Terraform niet welke objecten het zelf beheert.

Vier cruciale regels voor veilig state-beheer:
1. **Commit `terraform.tfstate` nooit naar Git.** De state-file kan gevoelige gegevens (zoals gegenereerde wachtwoorden, sleutels of connection strings) in platte tekst bevatten. Zet `*.tfstate`, `*.tfstate.*`, `.terraform/` en geheime `*.tfvars` altijd in `.gitignore`.
2. **Gebruik een remote backend in teams.** Bewaar de state centraal op versleutelde cloudopslag (zoals Azure Blob Storage, Amazon S3 of HCP Terraform) in plaats van op je eigen laptop.
3. **Schakel state locking in.** Locking voorkomt dat twee beheerders (of twee CI/CD-runs) tegelijkertijd `terraform apply` draaien en de state beschadigen.
4. **Bewerk `terraform.tfstate` nooit handmatig.** Gebruik uitsluitend `terraform state`-commando's (zoals `terraform state list` of `terraform state mv`) als aanpassing nodig is.

## Voorbeelduitvoer

Voorbeelduitvoer van `terraform plan -out=tfplan` op het lokale oefenvoorbeeld:

```text output
Terraform used the selected providers to generate the following execution plan.
Resource actions are indicated with the following symbols:
  + create

Terraform will perform the following actions:

  # local_file.server_manifest will be created
  + resource "local_file" "server_manifest" {
      + content              = <<-EOT
            Omgeving: test
            Beheerhost: SRV-APP01.voorbeeld.local
            Subnet: 10.10.20.0/24
        EOT
      + filename             = "./manifest-test.txt"
      + id                   = (known after apply)
    }

Plan: 1 to add, 0 to change, 0 to destroy.

Changes to Outputs:
  + manifest_pad = "./manifest-test.txt"
```

## Veelvoorkomende fouten

- **Handmatig wijzigingen doorvoeren in de cloudportal buiten Terraform om.** Hierdoor ontstaat *configuration drift*: bij de volgende `terraform plan` ziet Terraform het verschil en wil het de handmatige wijziging terugdraaien. Voer wijzigingen aan door Terraform beheerde resources altijd via de `.tf`-code door.
- **`terraform apply -auto-approve` gebruiken zonder `plan` te lezen.** Een schijnbaar kleine aanpassing (zoals het hernoemen van een subnet of resourcegroep) kan een `-/+` (vervanging) veroorzaken en lopende diensten weggooien.
- **`terraform.tfstate` of `.terraform/` per ongeluk committen.** De map `.terraform/` bevat grote provider-binaries en de state-file bevat gevoelige metadata. Controleer altijd eerst je `.gitignore`.
- **`Error acquiring the state lock`.** Een collega of CI-pipeline is nog bezig met een run, of een eerdere run is halverwege afgebroken. Controleer eerst zeker dat er geen andere `apply` meer loopt voordat je een lock handmatig vrijgeeft.
- **`Reference to undeclared input variable`.** Je gebruikt `var.regio` in `main.tf` zonder een bijbehorend `variable "regio" {}`-blok te declareren.

## Controle achteraf

1. Draai na een geslaagde `terraform apply` nogmaals `terraform plan`: wanneer alles synchroon staat meldt Terraform `No changes. Your infrastructure matches the configuration.`
2. Controleer opmaak en geldigheid met `terraform fmt -check` en `terraform validate` (geschikt om direct in een CI-workflow op te nemen).
3. Controleer met `git status` dat `.terraform/`, `tfplan` en `terraform.tfstate` niet worden meegenomen in je commit.
