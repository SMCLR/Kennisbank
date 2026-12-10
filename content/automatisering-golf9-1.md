---
id: auto-ps-foreach-parallel-performance
title: PowerShell 7 ForEach-Object -Parallel met $using: en ConcurrentBag
category: automatisering
subcategory: PowerShell
description: Parallelle verwerking in PowerShell 7 veilig en schaalbaar inrichten met ForEach-Object -Parallel, $using:-variabelen en thread-safe collecties zoals ConcurrentBag.
kind: script
platform: PowerShell 7
difficulty: gevorderd
tech: [PowerShell 7, .NET, Runspaces, ConcurrentBag]
tags: [PowerShell 7, ForEach-Object, Parallel, ThrottleLimit, using, ConcurrentBag, multithreading, performance, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-parallel-throttlelimiet, powershell-jobs-threadjob-runspaces-concept, auto-ps-stopwatch-measure-command-profiling]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell ForEach-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/foreach-object | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij beheertaken op tientallen of honderden servers, API-endpoints of bestanden zorgt sequentiële verwerking voor lange wachttijden door netwerk- of I/O-latentie. Met `ForEach-Object -Parallel` in PowerShell 7 voer je scriptblokken gelijktijdig uit in aparte runspaces. Door variabelen correct te delen via `$using:` en resultaten op te slaan in thread-safe .NET-collecties zoals `ConcurrentBag<T>`, voorkom je race conditions en onvolledige rapportages.

## Kernonderdelen en opties

| Onderdeel | Functie | Aandachtspunt in productie |
| --- | --- | --- |
| `-Parallel { ... }` | Voert het scriptblok per pipeline-object in een eigen runspace uit | Elke runspace start met een eigen scope zonder lokale functies |
| `-ThrottleLimit <int>` | Begrenst het aantal gelijktijdige threads (standaard `5`) | Stem af op CPU-cores, netwerkbandbreedte en API-rate-limits |
| `$using:variabele` | Kopieert een variabele uit de hoofdsessie naar de runspace | Alleen-lezen referentie; muteer geen gewone arrays of hashtables |
| `[System.Collections.Concurrent.ConcurrentBag[object]]` | Thread-safe ongeordende verzameling voor parallelle schrijfoperaties | Veilig aan te roepen vanuit meerdere threads tegelijk via `.Add()` |
| `-TimeoutSeconds <int>` | Stopt de volledige parallelle uitvoering na een maximale duur | Voorkomt hangende jobs bij niet-reagerende hosts |
| `-AsJob` | Voert de parallelle lus als achtergrondtaak uit | Handig om voortgang met `Receive-Job` en `Wait-Job` te bewaken |

## Stappenplan en voorbeeldscript

Het volgende script controleert gelijktijdig de HTTPS-bereikbaarheid van meerdere endpoints, schrijft resultaten veilig weg in een `ConcurrentBag` en houdt foutmeldingen gescheiden in een tweede thread-safe collectie.

```powershell safe
#requires -Version 7.0
using namespace System.Collections.Concurrent

$endpoints = @(
    'https://portal.contoso.local/health'
    'https://api.contoso.local/health'
    'https://auth.contoso.local/health'
    'https://monitoring.contoso.local/health'
)

$timeoutSec = 5
$resultaten = [ConcurrentBag[pscustomobject]]::new()
$fouten     = [ConcurrentBag[pscustomobject]]::new()

$endpoints | ForEach-Object -ThrottleLimit 8 -Parallel {
    $url     = $_
    $bagOk   = $using:resultaten
    $bagErr  = $using:fouten
    $timeout = $using:timeoutSec
    $timer   = [System.Diagnostics.Stopwatch]::StartNew()

    try {
        $resp = Invoke-WebRequest -Uri $url -Method Head -TimeoutSec $timeout -ErrorAction Stop
        $timer.Stop()
        $bagOk.Add([pscustomobject]@{
            Url        = $url
            StatusCode = [int]$resp.StatusCode
            DuurMs     = $timer.ElapsedMilliseconds
            Status     = 'OK'
        })
    }
    catch {
        $timer.Stop()
        $bagErr.Add([pscustomobject]@{
            Url     = $url
            DuurMs  = $timer.ElapsedMilliseconds
            Melding = $_.Exception.Message
        })
    }
}

$resultaten | Sort-Object Url | Format-Table -AutoSize
if ($fouten.Count -gt 0) {
    Write-Warning "Aantal mislukte controles: $($fouten.Count)"
    $fouten | Sort-Object Url | Format-Table -AutoSize
}
```

## Voorbeeld

```text output
Url                                  StatusCode DuurMs Status
---                                  ---------- ------ ------
https://api.contoso.local/health            200     42 OK
https://auth.contoso.local/health           200     58 OK
https://portal.contoso.local/health         200     35 OK

WARNING: Aantal mislukte controles: 1
Url                                      DuurMs Melding
---                                      ------ -------
https://monitoring.contoso.local/health    5004 The request was canceled due to the configured HttpClient.Timeout of 5 seconds elapsing.
```

## Veelvoorkomende fouten

- **Gewone array of `List<T>` vullen met `$using:`**: Een standaard `[System.Collections.Generic.List[object]]` of `@()` met `+=` is niet thread-safe en veroorzaakt corrupte data of `InvalidOperationException`. Gebruik altijd `ConcurrentBag<T>`, `ConcurrentQueue<T>` of laat de pipeline objecten direct teruggeven naar een variabele buiten de lus.
- **Eigen functies aanroepen binnen `-Parallel`**: Functies die in het hoofdscript zijn gedefinieerd, bestaan niet automatisch in de nieuwe runspace. Geef de functiedefinitie door via `$funcDef = ${function:Mijn-Functie}` en laad deze met `Set-Item -Path function:Mijn-Functie -Value $using:funcDef`, of importeer een module.
- **Te hoge `-ThrottleLimit` bij kleine taken**: Elke runspace heeft opstartkosten en geheugengebruik. Voor honderden razendsnelle lokale berekeningen is een gewone `foreach`-lus vaak sneller dan `-Parallel`.
- **Vergeten van PowerShell 7-vereiste**: In Windows PowerShell 5.1 bestaat de parameter `-Parallel` niet. Gebruik `#requires -Version 7.0` bovenaan het script voor een duidelijke foutmelding.

## Controle achteraf

Controleer dat alle invoeritems precies één keer zijn verwerkt (optelsom van geslaagde en mislukte items gelijk aan het totaal) en test het script op herhaalbaarheid.

```powershell safe
$totaalVerwerkt = $resultaten.Count + $fouten.Count
if ($totaalVerwerkt -ne $endpoints.Count) {
    throw "Verwacht $($endpoints.Count) resultaten, maar kreeg $totaalVerwerkt."
}
Write-Output "Verificatie geslaagd: alle $totaalVerwerkt endpoints verwerkt."
```

---
id: auto-ps-ternary-null-coalescing-operators
title: Moderne PowerShell 7-operatoren: ternair (?:), null-coalescing (??) en pipeline chains
category: automatisering
subcategory: PowerShell
description: Compactere en beter leesbare beheerscripts schrijven met PowerShell 7-operatoren zoals ?:, ??, ??=, && en ||.
kind: reference
platform: PowerShell 7
difficulty: beginner
tech: [PowerShell 7, Scripting]
tags: [PowerShell 7, ternaire operator, null-coalescing, pipeline chains, operatoren, syntax, clean code, automatisering]
wp: [P2-K1-W2, B1-K2-W1]
related: [powershell-basis, auto-ps-foreach-parallel-performance, auto-ps-errorrecord-erroractionpreference]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Operators | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_operators | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PowerShell 7 introduceerde moderne operatoren die veel voorkomende `if/else`-constructies, standaardwaarden bij `$null` en voorwaardelijke commandoketens terugbrengen tot één duidelijke regel. Dit maakt configuratie- en deploymentscripts korter, voorspelbaarder en makkelijker te onderhouden.

## Kernonderdelen en opties

| Operator | Naam | Werking | Vervangt klassieke syntax |
| --- | --- | --- | --- |
| `<cond> ? <waar> : <onwaar>` | Ternaire operator | Evalueert de voorwaarde en retourneert één van beide uitdrukkingen | `if (<cond>) { <waar> } else { <onwaar> }` |
| `$a ?? $b` | Null-coalescing | Geeft `$a` terug als deze niet `$null` is, anders `$b` | `if ($null -ne $a) { $a } else { $b }` |
| `$a ??= $b` | Null-coalescing assignment | Kent `$b` alleen toe aan `$a` wanneer `$a` gelijk is aan `$null` | `if ($null -eq $a) { $a = $b }` |
| `${a}?.Prop` | Null-conditional (experimenteel/7.1+) | Leest eigenschap of methode alleen als object niet `$null` is | `if ($null -ne $a) { $a.Prop }` |
| `<cmd1> && <cmd2>` | Pipeline chain AND | Voert `<cmd2>` alleen uit als `<cmd1>` slaagt (`$? -eq $true`) | `<cmd1>; if ($?) { <cmd2> }` |
| `<cmd1> || <cmd2>` | Pipeline chain OR | Voert `<cmd2>` alleen uit als `<cmd1>` faalt (`$? -eq $false`) | `<cmd1>; if (-not $?) { <cmd2> }` |

## Stappenplan en voorbeeldscript

Het voorbeeld hieronder combineert omgevingsvariabelen met standaardwaarden via `??`, bepaalt het logniveau met `?:` en gebruikt pipeline chains (`&&` en `||`) om een configuratiecheck en fallback uit te voeren.

```powershell safe
#requires -Version 7.0

# 1. Standaardwaarden instellen met null-coalescing (?? en ??=)
$omgeving   = $env:APP_ENV ?? 'Production'
$configPad  = $env:APP_CONFIG_PATH ?? '/etc/beheer/app.json'
$retryCount = $null
$retryCount ??= 3

# 2. Ternaire operator voor compacte keuzelogica
$logLevel = ($omgeving -eq 'Production') ? 'Warning' : 'Debug'
$isStrict = ($retryCount -ge 3) ? $true : $false

[pscustomobject]@{
    Omgeving   = $omgeving
    ConfigPad  = $configPad
    RetryCount = $retryCount
    LogLevel   = $logLevel
    StrictMode = $isStrict
}

# 3. Pipeline chains op basis van $? (exitcode / opdrachtstatus)
Test-Path -Path $configPad -ErrorAction SilentlyContinue | Out-Null
Get-Item -Path $configPad -ErrorAction SilentlyContinue &&
    Write-Output "Configuratiebestand gevonden: $configPad" ||
    Write-Warning "Configuratiebestand ontbreekt, standaardinstellingen worden gebruikt."
```

## Voorbeeld

```text output
Omgeving   : Production
ConfigPad  : /etc/beheer/app.json
RetryCount : 3
LogLevel   : Warning
StrictMode : True

WARNING: Configuratiebestand ontbreekt, standaardinstellingen worden gebruikt.
```

## Veelvoorkomende fouten

- **Lege string verwarren met `$null` bij `??`**: De operator `??` kijkt uitsluitend naar `$null`, niet naar een lege string `""` of witruimte. Wanneer een omgevingsvariabele leeg is gezet (`""`), geeft `??` die lege string terug. Gebruik `[string]::IsNullOrWhiteSpace($var) ? 'Default' : $var` als lege strings ook moeten terugvallen.
- **Spaties vergeten rond `?` en `:`**: Omdat `?` in PowerShell ook de alias is voor `Where-Object` en `:` voorkomt in scopes (`$script:x`) en stations (`C:`), zijn spaties rond `?` en `:` verplicht in ternaire expressies.
- **Pipeline chains gebruiken met cmdlets die `false` retourneren**: `Test-Path` geeft `$false` terug zonder fout, waardoor `$?` toch `$true` blijft en `&&` alsnog uitvoert. Gebruik `&&` en `||` daarom bij native executables (die een exitcode zetten) of cmdlets die een fout genereren bij falen.
- **Geneste ternaire operatoren**: Meerdere `?:`-operatoren in elkaar nesten vermindert de leesbaarheid sterk. Gebruik bij drie of meer keuzes liever een `switch`-statement.

## Controle achteraf

Verifieer de PowerShell-versie en test zowel het pad met als zonder ingevulde variabelen.

```powershell safe
$PSVersionTable.PSVersion
$testNull = $null
$testLeeg = ''
[pscustomobject]@{
    MetNull = ($testNull ?? 'Fallback')
    MetLeeg = ($testLeeg ?? 'Fallback')
    MetCheck = ([string]::IsNullOrWhiteSpace($testLeeg) ? 'Fallback' : $testLeeg)
}
```

---
id: auto-ps-validate-attributes-parameters
title: Parameter-validatie met ValidateSet, ValidatePattern, ValidateScript en ValidateNotNullOrEmpty
category: automatisering
subcategory: PowerShell
description: Ongeldige invoer direct aan de poort van PowerShell-functies afvangen met declaratieve parameter-validatieattributen en eigen foutmeldingen.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Advanced Functions, Validation]
tags: [PowerShell, ValidateSet, ValidatePattern, ValidateScript, ValidateNotNullOrEmpty, ValidateRange, parameters, invoervalidatie]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-advanced-functions-parameters-pipeline, auto-ps-comment-based-help-documentatie, auto-ps-errorrecord-erroractionpreference]
status: practice
errorcodes: []
source: Microsoft Learn about_Functions_Advanced_Parameters | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_functions_advanced_parameters | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts die zonder invoercontrole starten kunnen halverwege falen, verkeerde servers aanpassen of onduidelijke .NET-foutmeldingen tonen. Met ingebouwde parameter-validatieattributen controleert PowerShell alle argumenten nog voordat de eerste regel van je functie wordt uitgevoerd. Bovendien levert `ValidateSet` direct tab-completion op voor gebruikers.

## Kernonderdelen en opties

| Attribuut | Controleert op | Praktisch voorbeeld |
| --- | --- | --- |
| `[ValidateNotNullOrEmpty()]` | Waarde mag niet `$null`, leeg (`""`) of lege array zijn | Servernaam, gebruikersnaam of pad |
| `[ValidateSet('Dev','Test','Prod')]` | Waarde moet exact uit vaste lijst komen (+ tab-completion) | Omgeving, logniveau of actietype |
| `[ValidatePattern('^SRV-[A-Z]{2}-\d{3}$')]` | String moet voldoen aan een reguliere expressie | Naamgevingsconventie voor servers of tickets |
| `[ValidateRange(1, 65535)]` | Numerieke waarde binnen onder- en bovengrens | TCP-poort, retry-aantal of retentiedagen |
| `[ValidateLength(3, 32)]` | Minimale en maximale tekenlengte van een string | Groepsnaam of projectcode |
| `[ValidateScript({ ... })]` | Vrije PowerShell-expressie die `$true` moet teruggeven | Controleren of pad bestaat of eindigt op `.json` |

## Stappenplan en voorbeeldscript

In PowerShell 7 ondersteunen validatieattributen de eigenschap `ErrorMessage` waarmee je direct een begrijpelijke Nederlandse foutmelding teruggeeft aan de gebruiker.

```powershell safe
function Invoke-ServerDeployment {
    [CmdletBinding(SupportsShouldProcess)]
    param (
        [Parameter(Mandatory)]
        [ValidatePattern('^SRV-[A-Z]{2}-\d{3}$', ErrorMessage = "'{0}' voldoet niet aan naamgeving SRV-XX-000.")]
        [string]$ServerName,

        [Parameter(Mandatory)]
        [ValidateSet('Dev', 'Test', 'Acc', 'Prod')]
        [string]$Environment,

        [Parameter(Mandatory)]
        [ValidateNotNullOrEmpty()]
        [ValidateScript({
            if (-not (Test-Path -Path $_ -PathType Leaf)) {
                throw "Bestand '$_' bestaat niet."
            }
            if ([System.IO.Path]::GetExtension($_) -ne '.json') {
                throw "Bestand '$_' moet extensie .json hebben."
            }
            $true
        })]
        [string]$ConfigPath,

        [ValidateRange(1, 10)]
        [int]$MaxRetries = 3
    )

    if ($PSCmdlet.ShouldProcess($ServerName, "Deploy naar $Environment met $ConfigPath")) {
        [pscustomobject]@{
            Server      = $ServerName
            Environment = $Environment
            ConfigPath  = (Resolve-Path -Path $ConfigPath).Path
            MaxRetries  = $MaxRetries
            Status      = 'Gevalideerd'
        }
    }
}

# Geldige aanroep testen met -WhatIf
$tempJson = Join-Path $env:TEMP 'deploy-test.json'
'{}' | Set-Content -Path $tempJson -Encoding utf8
Invoke-ServerDeployment -ServerName 'SRV-NL-001' -Environment 'Prod' -ConfigPath $tempJson -WhatIf
```

## Voorbeeld

```text output
What if: Performing the operation "Deploy naar Prod met C:\Users\beheer\AppData\Local\Temp\deploy-test.json" on target "SRV-NL-001".

# Bij een ongeldige servernaam blokkeert PowerShell direct voor uitvoering:
Invoke-ServerDeployment: Cannot validate argument on parameter 'ServerName'. 'WEB01' voldoet niet aan naamgeving SRV-XX-000.
```

## Veelvoorkomende fouten

- **`ValidateNotNullOrEmpty` laat witruimte door**: Een string met alleen spaties (`"   "`) slaagt voor `ValidateNotNullOrEmpty`. Gebruik in PowerShell 7 `[ValidateNotNullOrWhiteSpace()]` om ook lege spaties te blokkeren.
- **Onleesbare foutmelding bij `ValidateScript`**: Als een `ValidateScript`-blok alleen `$false` teruggeeft, toont PowerShell de volledige code van het scriptblok in de foutmelding. Gooi daarom binnen `ValidateScript` een duidelijke `throw "Reden"` of gebruik `ErrorMessage` in PowerShell 7.
- **`ValidatePattern` is standaard niet hoofdlettergevoelig**: Reguliere expressies in PowerShell zijn standaard case-insensitive. Gebruik `(?-i)` aan het begin van het patroon als hoofdletters verplicht zijn.
- **Vergeten van `Mandatory` bij verplichte parameters**: Zonder `[Parameter(Mandatory)]` wordt de validatie niet uitgevoerd wanneer de parameter helemaal wordt weggelaten (tenzij er een ongeldige standaardwaarde staat).

## Controle achteraf

Test alle validatieregels zowel positief als negatief, idealiter geautomatiseerd met Pester of een korte verificatielus.

```powershell safe
$ongeldigeTests = @(
    @{ ServerName = 'WEB01';      Environment = 'Prod'; ConfigPath = $tempJson }
    @{ ServerName = 'SRV-NL-001'; Environment = 'Live'; ConfigPath = $tempJson }
    @{ ServerName = 'SRV-NL-001'; Environment = 'Prod'; ConfigPath = 'C:\bestaat-niet.json' }
)

foreach ($test in $ongeldigeTests) {
    try {
        Invoke-ServerDeployment @test -WhatIf -ErrorAction Stop
        Write-Warning "Onverwacht geslaagd voor $($test.ServerName)"
    }
    catch {
        Write-Output "Correct geblokkeerd: $($_.Exception.Message)"
    }
}
```

---
id: auto-ps-module-manifest-psd1-bouwen
title: Een eigen herbruikbare PowerShell-module (.psm1 en .psd1) bouwen met New-ModuleManifest
category: automatisering
subcategory: PowerShell
description: Losse beheerscripts omzetten naar een gestructureerde, versiebeheerde PowerShell-module met publieke/private functies en een modulemanifest (.psd1).
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Modules, New-ModuleManifest]
tags: [PowerShell, module, psm1, psd1, New-ModuleManifest, Export-ModuleMember, herbruikbaarheid, versiebeheer, automatisering]
wp: [P2-K1-W2, P2-K1-W1]
related: [powershell-modules-psgallery-profiel, auto-ps-private-repository-psresourceget, auto-ps-comment-based-help-documentatie]
status: practice
errorcodes: []
source: Microsoft Learn How to write a PowerShell module manifest | https://learn.microsoft.com/en-us/powershell/scripting/developer/module/how-to-write-a-powershell-module-manifest | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een team meerdere losse `.ps1`-scripts onderhoudt, ontstaat er code-duplicatie voor logging, authenticatie en rapportage. Door functies onder te brengen in een eigen PowerShell-module met een `.psm1`-bestand en een `.psd1`-manifest krijg je automatisch laden van commando's, expliciete versiebeheerregels, gecontroleerde export van publieke functies en eenvoudige distributie.

## Kernonderdelen en opties

| Onderdeel | Bestand / Pad | Functie |
| --- | --- | --- |
| RootModule | `Contoso.Beheer.psm1` | Laadt private en publieke `.ps1`-bestanden en exporteert publieke functies |
| ModuleManifest | `Contoso.Beheer.psd1` | Metadata: versie, auteur, minimale PowerShell-versie, afhankelijkheden en exports |
| `Public\`-map | `Public\Get-ServerStatus.ps1` | Functies die voor gebruikers beschikbaar komen na `Import-Module` |
| `Private\`-map | `Private\Write-AuditLog.ps1` | Interne hulpfuncties die verborgen blijven voor de aanroeper |
| `FunctionsToExport` | Sleutel in `.psd1` | Expliciete lijst van geëxporteerde functies (sneller voor auto-loading dan `*`) |
| `Test-ModuleManifest` | Ingebouwde cmdlet | Valideert de syntax en vereiste velden van het `.psd1`-manifest |

## Stappenplan en voorbeeldscript

Maak eerst de mappenstructuur aan, schrijf de loader in het `.psm1`-bestand en genereer vervolgens het manifest met `New-ModuleManifest`.

```powershell change
$moduleNaam = 'Contoso.Beheer'
$moduleRoot = Join-Path -Path 'C:\Beheer\Modules' -ChildPath $moduleNaam

New-Item -Path "$moduleRoot\Public", "$moduleRoot\Private" -ItemType Directory -Force | Out-Null

# Voorbeeld van een private hulpfunctie
@'
function Write-InternalLog {
    param([string]$Message)
    Write-Verbose "[$(Get-Date -Format 'HH:mm:ss')] $Message"
}
'@ | Set-Content -Path "$moduleRoot\Private\Write-InternalLog.ps1" -Encoding utf8

# Voorbeeld van een publieke functie
@'
function Get-BeheerHostInfo {
    [CmdletBinding()]
    param([string]$ComputerName = $env:COMPUTERNAME)

    Write-InternalLog -Message "Ophalen hostinformatie voor $ComputerName"
    [pscustomobject]@{
        ComputerName = $ComputerName
        PSVersion    = $PSVersionTable.PSVersion.ToString()
        Tijdstip     = Get-Date
    }
}
'@ | Set-Content -Path "$moduleRoot\Public\Get-BeheerHostInfo.ps1" -Encoding utf8

# Dynamische loader in het .psm1-bestand
@'
$privateFiles = Get-ChildItem -Path "$PSScriptRoot\Private\*.ps1" -ErrorAction SilentlyContinue
$publicFiles  = Get-ChildItem -Path "$PSScriptRoot\Public\*.ps1"  -ErrorAction SilentlyContinue

foreach ($file in @($privateFiles + $publicFiles)) {
    . $file.FullName
}

Export-ModuleMember -Function $publicFiles.BaseName
'@ | Set-Content -Path "$moduleRoot\$moduleNaam.psm1" -Encoding utf8

# Modulemanifest genereren
$manifestParams = @{
    Path                 = "$moduleRoot\$moduleNaam.psd1"
    RootModule           = "$moduleNaam.psm1"
    ModuleVersion        = '1.0.0'
    Author               = 'Team Infrastructuur'
    CompanyName          = 'Contoso'
    Description          = 'Interne beheerfuncties voor server- en configuratiebeheer.'
    PowerShellVersion    = '7.0'
    FunctionsToExport    = @('Get-BeheerHostInfo')
    CmdletsToExport      = @()
    VariablesToExport    = @()
    AliasesToExport      = @()
}
New-ModuleManifest @manifestParams
```

## Voorbeeld

```text output
# Uitvoer van Test-ModuleManifest en Import-Module:
ModuleType Version    PreRelease Name                                ExportedCommands
---------- -------    ---------- ----                                ----------------
Script     1.0.0                 Contoso.Beheer                      Get-BeheerHostInfo

ComputerName PSVersion Tijdstip
------------ --------- --------
SRV-BEHEER01 7.4.6     09-12-2026 21:40:12
```

## Veelvoorkomende fouten

- **Wildcard `*` laten staan bij `FunctionsToExport`**: Standaard genereert `New-ModuleManifest` een `*` wanneer je `FunctionsToExport` weglaat. Dit vertraagt module-auto-loading en voorkomt statische analyse door PSResourceGet en PSScriptAnalyzer. Noem publieke functies altijd expliciet.
- **Mapnaam en manifestnaam komen niet overeen**: Voor PowerShell module-auto-loading moet de map exact dezelfde naam hebben als het `.psd1`-bestand (`Contoso.Beheer\Contoso.Beheer.psd1`), eventueel met een versiesubmap (`Contoso.Beheer\1.0.0\Contoso.Beheer.psd1`).
- **Dot-sourcen vergeten in `.psm1`**: Zonder de punt (`. $file.FullName`) worden functies in een kindscope geladen en direct weer weggegooid.
- **Vergeten van `-Force` tijdens ontwikkelen**: Na het aanpassen van een `.ps1`-bestand laadt `Import-Module` zonder `-Force` de oude versie uit het geheugen. Gebruik `Import-Module $moduleRoot -Force` tijdens het testen.

## Controle achteraf

Valideer het manifest, importeer de module en controleer dat alleen de publieke functie is geëxporteerd en de private functie afgeschermd blijft.

```powershell safe
Test-ModuleManifest -Path 'C:\Beheer\Modules\Contoso.Beheer\Contoso.Beheer.psd1'
Import-Module -Name 'C:\Beheer\Modules\Contoso.Beheer\Contoso.Beheer.psd1' -Force
Get-Command -Module Contoso.Beheer
Get-BeheerHostInfo -Verbose
```

---
id: auto-ps-private-repository-psresourceget
title: Eigen interne PowerShell-repository beheren met Microsoft.PowerShell.PSResourceGet
category: automatisering
subcategory: PowerShell
description: Interne PowerShell-modules veilig publiceren, versies beheren en installeren via een eigen repository met PSResourceGet (de opvolger van PowerShellGet v2).
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell 7, PSResourceGet, NuGet]
tags: [PowerShell, PSResourceGet, Register-PSResourceRepository, Publish-PSResource, Install-PSResource, private repository, NuGet, modules]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-modules-psgallery-profiel, auto-ps-module-manifest-psd1-bouwen, powershell-pester-beheerscripts-testen]
status: practice
errorcodes: []
source: Microsoft Learn Microsoft.PowerShell.PSResourceGet | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In bedrijfsnetwerken mogen servers vaak geen modules direct van de publieke PowerShell Gallery downloaden en wil je eigen interne modules centraal distribueren. `Microsoft.PowerShell.PSResourceGet` is de snellere, moderne opvolger van `PowerShellGet` v2 en werkt zonder externe `NuGet.exe`-afhankelijkheid met zowel lokale bestandsshares als interne NuGet-feeds (zoals Azure Artifacts, GitHub Packages of ProGet).

## Kernonderdelen en opties

| Cmdlet | Functie | Vervangt (PowerShellGet v2) |
| --- | --- | --- |
| `Register-PSResourceRepository` | Registreert een interne SMB-share of NuGet v2/v3-feed | `Register-PSRepository` |
| `Get-PSResourceRepository` | Toont geregistreerde repositories, prioriteit en trust-status | `Get-PSRepository` |
| `Publish-PSResource` | Verpakt en publiceert een module of script naar de repository | `Publish-Module` / `Publish-Script` |
| `Find-PSResource` | Zoekt modules en versies in één of alle repositories | `Find-Module` |
| `Install-PSResource` | Installeert een module inclusief afhankelijkheden op het systeem | `Install-Module` |
| `Update-PSResource` | Werkt geïnstalleerde modules bij naar een nieuwere versie | `Update-Module` |

## Stappenplan en voorbeeldscript

In dit voorbeeld registreren we een interne lokale bestandsshare (of map) als vertrouwde repository, publiceren we onze eigen module en installeren we deze op een beheerwerkstation. Voor een interne NuGet-feed over HTTPS vervang je het pad door de feed-URL en geef je een API-sleutel mee via een omgevingsvariabele (`$env:NUGET_API_KEY`).

```powershell change
# Stap 1: Controleer of Microsoft.PowerShell.PSResourceGet beschikbaar is
Import-Module Microsoft.PowerShell.PSResourceGet -ErrorAction Stop

# Stap 2: Interne repository aanmaken (SMB-share of lokale testmap)
$repoPad = '\\fileserver.contoso.local\PSRepo$'
# Voor lokale test op één machine: $repoPad = 'C:\Beheer\PSRepo'
if (-not (Test-Path -Path $repoPad)) {
    New-Item -Path $repoPad -ItemType Directory -Force | Out-Null
}

# Stap 3: Repository registreren met hoge prioriteit en Trusted-status
Register-PSResourceRepository `
    -Name 'ContosoInternal' `
    -Uri $repoPad `
    -Trusted `
    -Priority 10 `
    -Force

# Stap 4: Eigen module publiceren naar de interne repository
Publish-PSResource `
    -Path 'C:\Beheer\Modules\Contoso.Beheer' `
    -Repository 'ContosoInternal'

# Voorbeeld voor een interne HTTPS NuGet-feed met token uit environment variable:
# Publish-PSResource -Path 'C:\Beheer\Modules\Contoso.Beheer' -Repository 'ContosoNuGet' -ApiKey $env:NUGET_API_KEY

# Stap 5: Module zoeken en installeren voor de huidige gebruiker
Find-PSResource -Name 'Contoso.Beheer' -Repository 'ContosoInternal'
Install-PSResource -Name 'Contoso.Beheer' -Repository 'ContosoInternal' -Scope CurrentUser
```

## Voorbeeld

```text output
Name            Version Repository      Description
----            ------- ----------      -----------
Contoso.Beheer  1.0.0   ContosoInternal Interne beheerfuncties voor server- en configuratiebeheer.

# Uitvoer van Get-PSResourceRepository:
Name            Uri                                    Trusted Priority
----            ---                                    ------- --------
ContosoInternal \\fileserver.contoso.local\PSRepo$     True    10
PSGallery       https://www.powershellgallery.com/...  False   50
```

## Veelvoorkomende fouten

- **Publiceren van dezelfde versie mislukt**: Een NuGet-repository staat niet toe dat versie `1.0.0` twee keer wordt overschreven. Verhoog eerst `ModuleVersion` in het `.psd1`-manifest (bijvoorbeeld naar `1.0.1`) met `Update-ModuleManifest` voordat je opnieuw publiceert.
- **Ontbrekende verplichte manifestvelden**: `Publish-PSResource` vereist dat `Author`, `Description` en `ModuleVersion` ingevuld zijn in het `.psd1`-bestand. Ontbreekt één van deze velden, dan weigert de publicatie direct.
- **Verkeerde `ApiVersion` bij HTTP-feeds**: Sommige interne feeds gebruiken NuGet v2 en andere v3. Als automatische detectie faalt, geef dan expliciet `-ApiVersion v3` of `-ApiVersion v2` mee bij `Register-PSResourceRepository`.
- **Verwarring tussen `PowerShellGet` en `PSResourceGet` repositories**: Repositories die je met `Register-PSRepository` (v2) hebt aangemaakt, worden niet automatisch overgenomen door `PSResourceGet`. Registreer ze expliciet met `Register-PSResourceRepository`.

## Controle achteraf

Controleer dat de repository correct staat ingesteld, de module geïnstalleerd is en zonder handmatig pad kan worden geïmporteerd.

```powershell safe
Get-PSResourceRepository -Name 'ContosoInternal'
Get-InstalledPSResource -Name 'Contoso.Beheer'
Import-Module -Name 'Contoso.Beheer' -Force
Get-Module -Name 'Contoso.Beheer' | Select-Object Name, Version, Path
```

---
id: auto-ps-errorrecord-erroractionpreference
title: Geavanceerde foutafhandeling: $ErrorActionPreference, -ErrorVariable en terminating errors
category: automatisering
subcategory: PowerShell
description: Het verschil tussen terminating en non-terminating errors beheersen met $ErrorActionPreference, -ErrorAction, -ErrorVariable en ErrorRecord-inspectie.
kind: concept
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, ErrorRecord, Try/Catch]
tags: [PowerShell, ErrorActionPreference, ErrorVariable, ErrorRecord, terminating errors, non-terminating errors, foutafhandeling, logging]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-foutafhandeling-try-catch, auto-ps-validate-attributes-parameters, auto-ps-ternary-null-coalescing-operators]
status: practice
errorcodes: []
source: Microsoft Learn about_Preference_Variables & ErrorRecord | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_preference_variables | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de grootste valkuilen in PowerShell is dat een `try/catch`-blok standaard geen fouten afvangt van cmdlets zoals `Get-Item` of `Get-Service`, omdat die meestal een *non-terminating error* genereren. Door bewust te sturen met `$ErrorActionPreference`, `-ErrorAction Stop`, `-ErrorVariable` en de eigenschappen van het `ErrorRecord`-object (`$_` in `catch`) bouw je betrouwbare scripts die zowel gecontroleerd stoppen als volledige foutcontext loggen.

## Kernonderdelen en opties

| Onderdeel | Gedrag | Beste toepassing |
| --- | --- | --- |
| `Terminating error` | Stopt de huidige pipeline direct en springt naar `catch` | Kritieke fouten (`throw`, `$PSCmdlet.ThrowTerminatingError()`) |
| `Non-terminating error` | Schrijft naar de Error-stream en verwerkt het volgende object | Bulkacties over meerdere bestanden of servers |
| `-ErrorAction Stop` | Maakt een non-terminating error van één cmdlet direct terminating | Altijd gebruiken binnen een `try`-blok |
| `$ErrorActionPreference = 'Stop'` | Stelt het standaardgedrag voor de hele scriptscope in | Aan het begin van kritieke automatiseringsscripts |
| `-ErrorVariable mijnFouten` | Verzamelt fouten van één aanroep in `$mijnFouten` (zonder `$` in de naam!) | Rapportage van mislukte items zonder de lus te onderbreken |
| `$PSCmdlet.WriteError()` | Schrijft een gestructureerd `ErrorRecord` vanuit een eigen functie | Eigen herbruikbare cmdlets die de `-ErrorAction` van de aanroeper respecteren |

## Stappenplan en voorbeeldscript

Het volgende script laat beide patronen zien: eerst een bulkcontrole met `-ErrorAction SilentlyContinue` en `-ErrorVariable` om alle mislukte paden te verzamelen, en daarna een kritieke stap in `try/catch` met volledige `ErrorRecord`-details.

```powershell safe
# Patroon 1: Bulkcontrole zonder onderbreking met -ErrorVariable
$paden = @('C:\Windows\System32\drivers\etc\hosts', 'C:\BestaatNiet\a.conf', 'C:\BestaatNiet\b.conf')
$gevonden = Get-Item -Path $paden -ErrorAction SilentlyContinue -ErrorVariable padFouten

Write-Output "Gevonden bestanden: $($gevonden.Count)"
foreach ($err in $padFouten) {
    [pscustomobject]@{
        TargetObject = $err.TargetObject
        Category     = $err.CategoryInfo.Category
        Exception    = $err.Exception.GetType().Name
        Melding      = $err.Exception.Message
    }
}

# Patroon 2: Kritieke actie met terminating error en gestructureerde logging
try {
    $inhoud = Get-Content -Path 'C:\BestaatNiet\verplicht.json' -Raw -ErrorAction Stop
    $null = $inhoud | ConvertFrom-Json -ErrorAction Stop
}
catch [System.Management.Automation.ItemNotFoundException] {
    $rec = $_
    Write-Warning "Bestand ontbreekt op regel $($rec.InvocationInfo.ScriptLineNumber): $($rec.TargetObject)"
}
catch {
    $rec = $_
    Write-Error "Onverwachte fout ($($rec.FullyQualifiedErrorId)): $($rec.Exception.Message)"
}
```

## Voorbeeld

```text output
Gevonden bestanden: 1

TargetObject         Category       Exception             Melding
------------         --------       ---------             -------
C:\BestaatNiet\a.conf ObjectNotFound ItemNotFoundException Cannot find path 'C:\BestaatNiet\a.conf' because it does not exist.
C:\BestaatNiet\b.conf ObjectNotFound ItemNotFoundException Cannot find path 'C:\BestaatNiet\b.conf' because it does not exist.

WARNING: Bestand ontbreekt op regel 18: C:\BestaatNiet\verplicht.json
```

## Veelvoorkomende fouten

- **`$`-teken zetten bij `-ErrorVariable`**: `-ErrorVariable $mijnFouten` is fout en werkt niet. Geef alleen de variabelenaam op (`-ErrorVariable mijnFouten`), en gebruik `+mijnFouten` om fouten over meerdere aanroepen heen aan te vullen.
- **`$ErrorActionPreference = 'Stop'` gebruiken rond modules van derden**: Binnen geavanceerde functies uit externe modules kan een globale `$ErrorActionPreference = 'Stop'` onverwacht interne controles afbreken. Gebruik bij voorkeur expliciet `-ErrorAction Stop` op de specifieke cmdlets binnen je `try`-blok.
- **Native commando's in `try/catch`**: Externe CLI-tools (`robocopy`, `git`, `ssh`) zetten `$LASTEXITCODE` maar gooien in PowerShell standaard geen terminating error (tenzij `$PSNativeCommandUseErrorActionPreference = $true` in PowerShell 7.4+). Controleer daarom expliciet `if ($LASTEXITCODE -ne 0)`.
- **Geen onderscheid maken in `catch`-blokken**: Een generieke `catch {}` verbergt programmeerfouten. Vang specifieke uitzonderingen apart af en log bij de algemene `catch` altijd `FullyQualifiedErrorId` en regelnummer.

## Controle achteraf

Controleer in PowerShell 7 de gedetailleerde weergave van de laatste fout via `Get-Error` en verifieer dat je script de juiste exitcode teruggeeft bij een fatale fout.

```powershell safe
# In PowerShell 7 toont Get-Error de volledige ErrorRecord-structuur
Get-Error -Newest 1
# Controleer het aantal fouten in de sessie
$Error.Count
```

---
id: auto-ps-excel-importexcel-rapporten
title: Excel-rapporten (.xlsx) met tabellen en grafieken genereren via ImportExcel
category: automatisering
subcategory: PowerShell
description: Geautomatiseerd professionele .xlsx-rapporten met meerdere tabbladen, opmaak, voorwaardelijke opmaak en grafieken bouwen zonder Microsoft Excel op de server.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, ImportExcel, Excel, Rapportage]
tags: [PowerShell, ImportExcel, Export-Excel, xlsx, rapportage, grafieken, ConditionalText, automatisering, serverbeheer]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-pscustomobject-rapporten-bouwen, powershell-modules-psgallery-profiel, auto-ps-private-repository-psresourceget]
status: practice
errorcodes: []
source: ImportExcel PowerShell Module (Doug Finke) | https://github.com/dfinke/ImportExcel | unverified | niet live gecontroleerd (2026-12)
---

## Doel

CSV-bestanden zijn handig voor scripts, maar voor management- en auditrapportages vragen collega's meestal om een opgemaakt Excel-bestand (`.xlsx`) met filters, meerdere werkbladen en grafieken. Op beheerservers en CI/CD-runners is Microsoft Excel niet geïnstalleerd (en COM-automatisering is instabiel in achtergrondtaken). De open-source module `ImportExcel` (gebaseerd op EPPlus) genereert razendsnel echte `.xlsx`-bestanden op Windows, Linux en macOS zonder Excel.

## Kernonderdelen en opties

| Onderdeel | Functie | Praktisch effect in `.xlsx` |
| --- | --- | --- |
| `Export-Excel` | Schrijft PowerShell-objecten naar een `.xlsx`-werkblad | Maakt nieuw bestand aan of voegt tabblad toe |
| `-WorksheetName` | Bepaalt de naam van het tabblad | Meerdere datasets in één werkmap combineren |
| `-TableName` / `-TableStyle` | Zet het gegevensbereik om in een Excel-tabel | Automatische filterknoppen en zebra-arcering |
| `-AutoSize` / `-FreezeTopRow` | Past kolombreedtes aan en zet kopregel vast | Direct leesbaar zonder handmatige opmaak |
| `New-ConditionalText` | Markeert cellen op basis van tekst of drempelwaarde | Bijv. rood markeren bij status `Stopped` of `< 15%` vrije schijfruimte |
| `New-ExcelChartDefinition` | Definieert een kolom-, staaf- of lijndiagram | Visualiseert trends of bezetting naast de tabel |

## Stappenplan en voorbeeldscript

Installeer de module eenmalig (via `Install-PSResource -Name ImportExcel -Scope CurrentUser`) en bouw vervolgens een rapport met twee tabbladen, voorwaardelijke opmaak en een grafiek.

```powershell change
#requires -Modules ImportExcel

$rapportPad = Join-Path -Path $env:TEMP -ChildPath "ServerCapaciteit_$(Get-Date -Format 'yyyyMMdd').xlsx"
if (Test-Path -Path $rapportPad) {
    Remove-Item -Path $rapportPad -Force
}

$schijfData = @(
    [pscustomobject]@{ Server = 'SRV-APP-01'; Schijf = 'C:'; VrijGB = 42;  TotaalGB = 100; Status = 'OK' }
    [pscustomobject]@{ Server = 'SRV-DB-01';  Schijf = 'D:'; VrijGB = 12;  TotaalGB = 200; Status = 'Waarschuwing' }
    [pscustomobject]@{ Server = 'SRV-WEB-01'; Schijf = 'C:'; VrijGB = 68;  TotaalGB = 100; Status = 'OK' }
    [pscustomobject]@{ Server = 'SRV-LOG-01'; Schijf = 'E:'; VrijGB = 5;   TotaalGB = 150; Status = 'Kritiek' }
)

$opmaakKritiek = New-ConditionalText -Text 'Kritiek' -ConditionalTextColor DarkRed -BackgroundColor LightPink
$opmaakWaarsch = New-ConditionalText -Text 'Waarschuwing' -ConditionalTextColor DarkOrange -BackgroundColor LightYellow

$grafiek = New-ExcelChartDefinition `
    -Title 'Vrije schijfruimte per server (GB)' `
    -ChartType ColumnClustered `
    -XRange 'Server' `
    -YRange 'VrijGB' `
    -Row 1 -Column 7 `
    -Width 480 -Height 280

$excelParams = @{
    Path                    = $rapportPad
    WorksheetName           = 'Schijfbezetting'
    TableName               = 'SchijfTabel'
    TableStyle              = 'Medium9'
    AutoSize                = $true
    FreezeTopRow            = $true
    ConditionalText         = @($opmaakKritiek, $opmaakWaarsch)
    ExcelChartDefinition    = $grafiek
}

$schijfData | Export-Excel @excelParams

# Tweede tabblad met alleen aandachtspunten toevoegen
$schijfData |
    Where-Object { $_.Status -ne 'OK' } |
    Export-Excel -Path $rapportPad -WorksheetName 'Actielijst' -TableName 'ActieTabel' -AutoSize -FreezeTopRow

Write-Output "Rapport aangemaakt: $rapportPad"
```

## Voorbeeld

```text output
Rapport aangemaakt: C:\Users\beheer\AppData\Local\Temp\ServerCapaciteit_20261209.xlsx

# Uitvoer van Get-ExcelSheetInfo op het gegenereerde bestand:
Name            Index Hidden  Dimensions Path
----            ----- ------  ---------- ----
Schijfbezetting     1 Visible A1:E5      C:\Users\beheer\AppData\Local\Temp\ServerCapaciteit_20261209.xlsx
Actielijst          2 Visible A1:E3      C:\Users\beheer\AppData\Local\Temp\ServerCapaciteit_20261209.xlsx
```

## Veelvoorkomende fouten

- **Oude rijen blijven staan bij overschrijven**: Als je opnieuw naar een bestaand `.xlsx`-bestand schrijft zonder `-ClearSheet` of het bestand eerst te verwijderen, kunnen oude rijen onder de nieuwe dataset blijven staan. Verwijder het doelbestand vooraf of gebruik `-ClearSheet`.
- **Dubbele `TableName` in dezelfde werkmap**: Excel eist dat elke tabelnaam uniek is binnen de hele werkmap en geen spaties bevat. Gebruik duidelijke namen zonder spaties zoals `SchijfTabel` en `ActieTabel`.
- **Bestand staat open in Excel**: Wanneer het `.xlsx`-bestand geopend is op een werkstation, mislukt `Export-Excel` met een bestandsvergrendelingsfout (`IOException`). Schrijf daarom met een tijdstempel in de bestandsnaam of naar een staging-pad.
- **Ongewenste eigenschappen door `Select-Object` vergeten**: Als je ruwe .NET- of AD-objecten direct doorgeeft aan `Export-Excel`, ontstaan er tientallen overbodige kolommen. Vorm objecten altijd eerst met `[pscustomobject]` of `Select-Object`.

## Controle achteraf

Inspecteer de gegenereerde werkbladen en lees de tabel weer terug met `Import-Excel` om te verifiëren dat alle rijen en kolommen intact zijn.

```powershell safe
Get-ExcelSheetInfo -Path $rapportPad
Import-Excel -Path $rapportPad -WorksheetName 'Actielijst' | Format-Table -AutoSize
```

---
id: auto-ps-ssh-remoting-linux-windows
title: Cross-platform PowerShell 7 Remoting over SSH tussen Windows en Linux
category: automatisering
subcategory: PowerShell
description: PowerShell 7 Remoting via OpenSSH configureren zodat je met New-PSSession en Invoke-Command uniform Windows- en Linux-servers beheert.
kind: procedure
platform: PowerShell 7 / Windows / Linux
difficulty: gevorderd
tech: [PowerShell 7, OpenSSH, Linux, Windows]
tags: [PowerShell 7, SSH Remoting, OpenSSH, sshd_config, New-PSSession, Invoke-Command, cross-platform, Linux, Windows]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-remoting-invoke-command, auto-ps-foreach-parallel-performance, auto-ps-errorrecord-erroractionpreference]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Remoting Over SSH | https://learn.microsoft.com/en-us/powershell/scripting/security/remoting/ssh-remoting-in-powershell | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel PowerShell Remoting gebruikt WinRM (WS-Man), wat uitstekend werkt binnen een Active Directory-domein maar lastig is in hybride Windows/Linux-omgevingen en DMZ-segmenten. PowerShell 7 ondersteunt native Remoting over SSH (poort 22) met sleutelauthenticatie. Zo gebruik je één set commando's (`New-PSSession`, `Invoke-Command`, `Enter-PSSession`) en gestructureerde PowerShell-objecten over beide besturingssystemen heen.

## Kernonderdelen en opties

| Onderdeel | Doel | Locatie / Configuratie |
| --- | --- | --- |
| `Subsystem powershell` | Registreert `pwsh` als SSH-subsysteem op de doelhost | Linux: `/etc/ssh/sshd_config`, Windows: `C:\ProgramData\ssh\sshd_config` |
| `pwsh -sshs -NoLogo` | Start PowerShell 7 in SSH-servermodus zonder banner | Exacte aanroep achter de `Subsystem`-regel |
| `New-PSSession -HostName` | Opent een persistente PowerShell-sessie over SSH | Vervangt `-ComputerName` (WinRM) door `-HostName` (SSH) |
| `-KeyFilePath` | Verwijst naar de private SSH-sleutel voor wachtwoordloze login | Bijv. `~/.ssh/id_ed25519` |
| `-SSHTransport` | Forceert expliciet SSH-transport in plaats van WinRM | Handig wanneer parameters worden gecombineerd via splatting |
| `Copy-Item -ToSession` | Kopieert bestanden rechtstreeks over een actieve SSH-PSSession | Werkt bidirectioneel (`-ToSession` en `-FromSession`) |

## Stappenplan en voorbeeldscript

**Stap 1: PowerShell-subsysteem activeren op een Linux-server (Ubuntu/Debian/RHEL).**
Voeg de `Subsystem`-regel toe aan `/etc/ssh/sshd_config`, test de configuratie met `sshd -t` en herstart de SSH-daemon.

```bash change
# Controleer het pad naar pwsh (meestal /usr/bin/pwsh)
which pwsh

# Voeg het PowerShell-subsysteem toe als het nog niet bestaat
if ! grep -q '^Subsystem[[:space:]]\+powershell' /etc/ssh/sshd_config; then
    echo 'Subsystem powershell /usr/bin/pwsh -sshs -NoLogo' | sudo tee -a /etc/ssh/sshd_config
fi

# Configuratie valideren en sshd herladen
sudo sshd -t && sudo systemctl reload sshd
```

**Stap 2: Vanaf een Windows- of Linux-beheerstation verbinden met PowerShell 7.**
Op een Windows-doelhost gebruik je in `C:\ProgramData\ssh\sshd_config` het korte 8.3-pad zonder spaties, bijvoorbeeld `Subsystem powershell c:/progra~1/powershell/7/pwsh.exe -sshs -NoLogo`.

```powershell safe
#requires -Version 7.0

$sshParams = @{
    HostName    = 'srv-lin-01.contoso.local'
    UserName    = 'beheer'
    KeyFilePath = (Join-Path -Path $HOME -ChildPath '.ssh/id_ed25519')
}

$sessie = New-PSSession @sshParams

try {
    Invoke-Command -Session $sessie -ScriptBlock {
        [pscustomobject]@{
            Hostnaam  = [System.Net.Dns]::GetHostName()
            OS        = $PSVersionTable.OS
            PSVersion = $PSVersionTable.PSVersion.ToString()
            Uptime    = (Get-Uptime).ToString('dd\.hh\:mm')
        }
    }
}
finally {
    if ($sessie) {
        Remove-PSSession -Session $sessie
    }
}
```

## Voorbeeld

```text output
Hostnaam       : srv-lin-01
OS             : Ubuntu 24.04.1 LTS
PSVersion      : 7.4.6
Uptime         : 14.06:22
PSComputerName : srv-lin-01.contoso.local
RunspaceId     : 8a1f3c2d-9b44-4e11-9c7b-2e7f4a0c1b90
```

## Veelvoorkomende fouten

- **Spaties in het Windows-pad in `sshd_config`**: Op Windows kan OpenSSH struikelen over `C:\Program Files\PowerShell\7\pwsh.exe`. Gebruik altijd het korte pad zonder spaties (`c:/progra~1/powershell/7/pwsh.exe -sshs -NoLogo`), op te vragen met `cmd /c for %A in ("C:\Program Files\PowerShell\7\pwsh.exe") do @echo %~sA`.
- **Vergeten van `-NoLogo` bij het subsysteem**: Zonder `-NoLogo` verstuurt `pwsh` een tekstbanner over stdin/stdout, wat de binaire PSRP-handshake direct laat mislukken met `The background process reported an error`.
- **Onbekende hostkey bij eerste verbinding**: Als de doelserver nog niet in `~/.ssh/known_hosts` staat, kan een niet-interactief script blijven wachten op bevestiging. Voeg de vertrouwde hostkey vooraf toe met `ssh-keyscan` en controleer de fingerprint.
- **Verkeerde bestandsrechten op de private key**: OpenSSH weigert een sleutelbestand dat leesbaar is voor andere gebruikers. Zorg op Linux voor `chmod 600 ~/.ssh/id_ed25519` en op Windows dat alleen de eigenaar leestoegang heeft via `icacls`.

## Controle achteraf

Test eerst de pure SSH-subsysteemverbinding met de `ssh`-client en voer daarna een korte `Invoke-Command`-check uit.

```powershell safe
# Test of het SSH-subsysteem reageert (moet een versie teruggeven)
Invoke-Command -HostName 'srv-lin-01.contoso.local' -UserName 'beheer' -KeyFilePath "$HOME/.ssh/id_ed25519" -ScriptBlock {
    $PSVersionTable.PSVersion.ToString()
}
```

---
id: auto-ps-stopwatch-measure-command-profiling
title: Trage PowerShell-scripts profilen en versnellen (Generic List vs +=, HashTable, Measure-Command)
category: automatisering
subcategory: PowerShell
description: Prestatieknelpunten in PowerShell-scripts meetbaar maken met Measure-Command en Stopwatch, en versnellen met Generic.List en HashTable-lookups.
kind: troubleshooting
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, .NET, Performance, Profiling]
tags: [PowerShell, Measure-Command, Stopwatch, Generic List, HashTable, performance, profiling, optimalisatie, arrays]
wp: [P2-K1-W2, B1-K3-W2]
related: [powershell-splatting-hashtables-arrays, auto-ps-foreach-parallel-performance, powershell-pscustomobject-rapporten-bouwen]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Scripting Performance Considerations | https://learn.microsoft.com/en-us/powershell/scripting/dev-cross-plat/performance/script-authoring-considerations | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheerscript dat met 50 testgebruikers binnen twee seconden klaar is, kan bij 10.000 productiegebruikers plotseling minuten of uren duren. Vaak ligt de oorzaak bij twee klassieke patronen: arrays opbouwen met `+=` (wat bij elke iteratie de hele array opnieuw kopieert in het geheugen) en geneste `Where-Object`-zoekopdrachten binnen een lus. Met gericht meten (`Measure-Command` en `Stopwatch`) en .NET-collecties breng je de looptijd terug van minuten naar milliseconden.

## Kernonderdelen en opties

| Techniek | Tijdscomplexiteit | Voordeel ten opzichte van klassiek patroon |
| --- | --- | --- |
| `Measure-Command { ... }` | Meet volledige blokduur | Snel twee implementaties vergelijken |
| `[System.Diagnostics.Stopwatch]` | Milliseconden- of tick-precisie | Verschillende fases binnen één script timen zonder pipeline-uitvoer te onderdrukken |
| Pipeline-toewijzing (`$res = foreach (...) { ... }`) | `O(n)` | Vervangt `@()` + `+=` (`O(n^2)`) zonder extra .NET-syntax |
| `[System.Collections.Generic.List[object]]` | `O(1)` per `.Add()` | Ideaal wanneer items op meerdere plekken dynamisch worden toegevoegd |
| `HashTable` (`@{}`) als lookup-index | `O(1)` per lookup | Duizenden keren sneller dan `Where-Object` binnen een `foreach`-lus (`O(n*m)`) |
| `foreach ($x in $lijst)` vs `ForEach-Object` | Minder pipeline-overhead | Directe `foreach`-statement is aanzienlijk sneller bij grote geheugenlijsten |

## Stappenplan en voorbeeldscript

Het onderstaande benchmarkscript vergelijkt op een veilige manier (zonder wijzigingen op het systeem) drie veelvoorkomende scenario's op 5.000 testobjecten.

```powershell safe
$aantal = 5000
$gebruikers = 1..$aantal | ForEach-Object {
    [pscustomobject]@{ Id = $_; Naam = "user$_"; AfdelingId = ($_ % 50) + 1 }
}
$afdelingen = 1..50 | ForEach-Object {
    [pscustomobject]@{ AfdelingId = $_; AfdelingNaam = "Afdeling-$_" }
}

# Benchmark 1: Array += vs Generic.List vs directe foreach-assignment
$tijdPlusIs = (Measure-Command {
    $lijst = @()
    foreach ($u in $gebruikers) {
        $lijst += $u.Naam
    }
}).TotalMilliseconds

$tijdGenericList = (Measure-Command {
    $lijst = [System.Collections.Generic.List[string]]::new($aantal)
    foreach ($u in $gebruikers) {
        $lijst.Add($u.Naam)
    }
}).TotalMilliseconds

$tijdForeachAssign = (Measure-Command {
    $lijst = foreach ($u in $gebruikers) {
        $u.Naam
    }
}).TotalMilliseconds

# Benchmark 2: Where-Object in lus vs HashTable lookup
$tijdWhereLookup = (Measure-Command {
    $koppeling = foreach ($u in $gebruikers) {
        $afd = $afdelingen | Where-Object { $_.AfdelingId -eq $u.AfdelingId }
        "$($u.Naam):$($afd.AfdelingNaam)"
    }
}).TotalMilliseconds

$tijdHashLookup = (Measure-Command {
    $afdIndex = @{}
    foreach ($a in $afdelingen) {
        $afdIndex[$a.AfdelingId] = $a.AfdelingNaam
    }
    $koppeling = foreach ($u in $gebruikers) {
        "$($u.Naam):$($afdIndex[$u.AfdelingId])"
    }
}).TotalMilliseconds

@(
    [pscustomobject]@{ Test = 'Array met +=';          DuurMs = [math]::Round($tijdPlusIs, 1) }
    [pscustomobject]@{ Test = 'Generic.List.Add()';    DuurMs = [math]::Round($tijdGenericList, 1) }
    [pscustomobject]@{ Test = 'Foreach-toewijzing';    DuurMs = [math]::Round($tijdForeachAssign, 1) }
    [pscustomobject]@{ Test = 'Where-Object in lus';   DuurMs = [math]::Round($tijdWhereLookup, 1) }
    [pscustomobject]@{ Test = 'HashTable-lookup';      DuurMs = [math]::Round($tijdHashLookup, 1) }
) | Format-Table -AutoSize
```

## Voorbeeld

```text output
Test                DuurMs
----                ------
Array met +=         612.4
Generic.List.Add()     4.8
Foreach-toewijzing     3.2
Where-Object in lus 1845.7
HashTable-lookup       5.1
```

## Veelvoorkomende fouten

- **Optimaliseren zonder eerst te meten**: Grote tijdwinst zit vaak in één enkele I/O- of API-aanroep (zoals `Get-ADUser` binnen een lus in plaats van één query vooraf), niet in micro-optimalisaties van stringmanipulatie. Meet daarom eerst elke fase met `[System.Diagnostics.Stopwatch]::StartNew()`.
- **Geheugengebruik bij directe `foreach`-lussen negeren**: Een `foreach ($lijn in Get-Content groot.log)` laadt het volledige bestand eerst in RAM. Bij logbestanden van meerdere gigabytes is streaming via de pipeline of `[System.IO.StreamReader]` beter voor het geheugen.
- **Uitvoer verliezen bij `Measure-Command`**: `Measure-Command` slokt de standaarduitvoer van het scriptblok op. Gebruik `Stopwatch` als je tegelijkertijd wilt controleren dat de geoptimaliseerde versie exact hetzelfde resultaat teruggeeft.
- **Dubbele sleutels in een `HashTable`-index**: Bij `$index[$key] = $waarde` overschrijft een dubbele sleutel stilzwijgend de vorige waarde. Gebruik `$index.Add($key, $waarde)` als sleutels gegarandeerd uniek moeten zijn, of groepeer naar een lijst per sleutel.

## Controle achteraf

Controleer na een optimalisatie altijd zowel de snelheidswinst als de inhoudelijke gelijkheid van de uitvoer met `Compare-Object`.

```powershell safe
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$resultaat = foreach ($u in $gebruikers) { $u.Naam }
$sw.Stop()
Write-Output "Aantal items: $($resultaat.Count) in $($sw.ElapsedMilliseconds) ms"
```

---
id: auto-ps-comment-based-help-documentatie
title: Gestandaardiseerde scriptdocumentatie schrijven met Comment-Based Help
category: automatisering
subcategory: PowerShell
description: PowerShell-scripts en functies voorzien van gestandaardiseerde documentatie (.SYNOPSIS, .PARAMETER, .EXAMPLE) die direct werkt met Get-Help.
kind: reference
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: beginner
tech: [PowerShell, Get-Help, Documentatie]
tags: [PowerShell, Comment-Based Help, Get-Help, SYNOPSIS, DESCRIPTION, PARAMETER, EXAMPLE, documentatie, onderhoudbaarheid]
wp: [P2-K1-W2, P2-K1-W1]
related: [powershell-advanced-functions-parameters-pipeline, auto-ps-module-manifest-psd1-bouwen, auto-ps-validate-attributes-parameters]
status: practice
errorcodes: []
source: Microsoft Learn about_Comment_Based_Help | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_comment_based_help | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Goed geschreven beheerscripts worden maanden later door collega's of door jezelf opnieuw gebruikt. Door direct boven of binnen elke functie en elk script een gestandaardiseerd Comment-Based Help-blok (`<# ... #>`) op te nemen, kan iedere beheerder met het standaardcommando `Get-Help` direct de syntaxis, parameters, praktijkvoorbeelden en bijwerkingen opvragen zonder de broncode door te spitten.

## Kernonderdelen en opties

| Keyword | Verplicht / Aanbevolen | Inhoud |
| --- | --- | --- |
| `.SYNOPSIS` | Sterk aanbevolen | Korte samenvatting in één zin van wat de functie of het script doet |
| `.DESCRIPTION` | Aanbevolen | Uitgebreide toelichting over werking, randvoorwaarden en idempotentie |
| `.PARAMETER <Naam>` | Voor elke parameter | Beschrijft doel, toegestane waarden en standaardgedrag van de parameter |
| `.EXAMPLE` | Minimaal 1 à 2 | Concrete aanroep met uitleg van het verwachte resultaat (meerdere blokken mogelijk) |
| `.INPUTS` / `.OUTPUTS` | Optioneel | Welke objecttypes via de pipeline binnenkomen en teruggegeven worden |
| `.NOTES` | Aanbevolen | Auteur, versie, vereiste rechten of wijzigingsdatum |
| `.LINK` | Optioneel | URL naar interne wiki/documentatie of naam van gerelateerde functie |

## Stappenplan en voorbeeldscript

Plaats het Comment-Based Help-blok direct boven de `function`-declaratie (met maximaal één lege regel ertussen) of als allereerste blok binnen de accolades van de functie.

```powershell safe
function Clear-OldLogFiles {
    <#
    .SYNOPSIS
        Verwijdert logbestanden ouder dan een opgegeven aantal dagen.

    .DESCRIPTION
        Doorzoekt een opgegeven logmap op bestanden met extensie .log die ouder zijn dan
        de ingestelde retentieperiode. Ondersteunt -WhatIf en -Confirm via SupportsShouldProcess
        zodat je eerst veilig een droogtest kunt draaien.

    .PARAMETER Path
        Het volledige pad naar de map met logbestanden.

    .PARAMETER RetentionDays
        Aantal dagen dat logbestanden bewaard blijven. Standaard 30 dagen.

    .EXAMPLE
        Clear-OldLogFiles -Path 'C:\Logs\IIS' -RetentionDays 14 -WhatIf
        Toont welke .log-bestanden ouder dan 14 dagen verwijderd zouden worden zonder iets aan te passen.

    .EXAMPLE
        Clear-OldLogFiles -Path 'C:\Logs\App' -RetentionDays 60 -Verbose
        Verwijdert alle .log-bestanden ouder dan 60 dagen en toont details per bestand.

    .OUTPUTS
        System.Management.Automation.PSCustomObject

    .NOTES
        Auteur: Team Infrastructuur
        Versie: 1.0.0
    #>
    [CmdletBinding(SupportsShouldProcess)]
    param (
        [Parameter(Mandatory)]
        [ValidateScript({ Test-Path -Path $_ -PathType Container })]
        [string]$Path,

        [ValidateRange(1, 3650)]
        [int]$RetentionDays = 30
    )

    $grensDatum = (Get-Date).AddDays(-$RetentionDays)
    $kandidaten = Get-ChildItem -Path $Path -Filter '*.log' -File |
        Where-Object { $_.LastWriteTime -lt $grensDatum }

    foreach ($bestand in $kandidaten) {
        if ($PSCmdlet.ShouldProcess($bestand.FullName, 'Verwijderen verouderd logbestand')) {
            Remove-Item -Path $bestand.FullName -ErrorAction Stop
            [pscustomobject]@{
                Bestand       = $bestand.FullName
                LaatstGewijz  = $bestand.LastWriteTime
                Actie         = 'Verwijderd'
            }
        }
    }
}

# Documentatie opvragen zoals bij ingebouwde cmdlets
Get-Help -Name Clear-OldLogFiles -Examples
```

## Voorbeeld

```text output
NAME
    Clear-OldLogFiles

SYNOPSIS
    Verwijdert logbestanden ouder dan een opgegeven aantal dagen.

    -------------------------- EXAMPLE 1 --------------------------

    PS > Clear-OldLogFiles -Path 'C:\Logs\IIS' -RetentionDays 14 -WhatIf
    Toont welke .log-bestanden ouder dan 14 dagen verwijderd zouden worden zonder iets aan te passen.

    -------------------------- EXAMPLE 2 --------------------------

    PS > Clear-OldLogFiles -Path 'C:\Logs\App' -RetentionDays 60 -Verbose
    Verwijdert alle .log-bestanden ouder dan 60 dagen en toont details per bestand.
```

## Veelvoorkomende fouten

- **Twee of meer lege regels tussen help-blok en `function`**: Als er meer dan één lege regel staat tussen `#>` en `function Naam`, negeert PowerShell het hele help-blok zonder foutmelding. Plaats het blok bij voorkeur direct binnen de openingsaccolade `{` van de functie.
- **Typefout in `.PARAMETER`-naam**: Als `.PARAMETER RetentieDagen` niet exact overeenkomt met `$RetentionDays` in het `param()`-blok, wordt de parameteromschrijving genegeerd bij `Get-Help -Full`.
- **Verkeerde plaatsing bij een los `.ps1`-script**: Voor een los script moet het help-blok helemaal bovenaan staan (eventueel na `#requires`-regels en commentaar), gevolgd door een lege regel vóór de eerste uitvoerbare regel of `function`-definitie, anders koppelt PowerShell het blok aan de eerste functie in plaats van aan het script.
- **Vergeten van `-Full` en `-Parameter *` bij testen**: `Get-Help Naam` toont alleen de verkorte weergave. Controleer altijd met `Get-Help Naam -Full` of alle parameters en voorbeelden zichtbaar zijn.

## Controle achteraf

Valideer dat `Get-Help` alle velden correct herkent en geen lege parameteromschrijvingen overlaat.

```powershell safe
$help = Get-Help -Name Clear-OldLogFiles -Full
[pscustomobject]@{
    HeeftSynopsis   = -not [string]::IsNullOrWhiteSpace($help.Synopsis)
    AantalExamples  = $help.examples.example.Count
    ParametersMetUitleg = ($help.parameters.parameter | Where-Object { $_.description }).Count
}
```
