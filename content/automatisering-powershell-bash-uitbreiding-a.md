---
id: powershell-splatting-hashtables-arrays
title: PowerShell splatting, hashtables en arrays gebruiken
category: automatisering
subcategory: powershell
description: Datastructuren zoals arrays, ArrayLists en hashtables effectief inzetten en cmdlet-parameters leesbaar doorgeven via splatting.
kind: script
platform: Platformonafhankelijk (PowerShell 5.1 / PowerShell 7+)
difficulty: gemiddeld
tech: [PowerShell, PowerShell 7, Windows PowerShell]
tags: [powershell, splatting, hashtable, array, generic-list, arraylist, parameters, ordered, datastructuren, clean-code]
wp: [B1-K1-W2, P2-K2-W2]
related: [powershell-basis, powershell-pscustomobject-rapporten-bouwen, powershell-pipeline-objects-select-where, powershell-active-directory-bulk-onderhoud]
status: official
errorcodes: []
source: Microsoft Learn PowerShell Documentation | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je gebruikt arrays, lijsten en hashtables om meerdere waarden of sleutel-waardeparen op te slaan tijdens systeembeheer. Met **splatting** (`@Params` in plaats van `$Params`) geef je een hashtable vol parameters in één keer door aan een cmdlet, zodat lange regels met backticks verdwijnen en je conditioneel parameters kunt toevoegen.

## Datastructuren en splatting in overzicht

Kies altijd de juiste collectie voor je taak om trage scripts bij grote datasets te voorkomen:

| Structuur | Syntaxis | Eigenschap | Beste toepassing |
| :--- | :--- | :--- | :--- |
| Standaard array | `@('SRV-01', 'SRV-02')` | Vaste grootte (`+=` kopieert telkens de hele array) | Kleine, statische lijsten tot enkele honderden items |
| Generic List | `[System.Collections.Generic.List[object]]::new()` | Dynamisch uitbreidbaar met `.Add()`, snel en typeveilig | Grote lussen en rapportages (duizenden objecten) |
| Hashtable | `@{ Name = 'SRV-01'; IP = '10.20.10.5' }` | Ongeordende sleutel-waardeparen, razendsnelle lookup | Splatting, configuratiemappen en snelle ID-opzoektabellen |
| Ordered dictionary | `[ordered]@{ Stap = 1; Naam = 'Check' }` | Behoudt invoervolgorde van sleutels | Conversie naar `[PSCustomObject]` of gestructureerde JSON |

> [!VERIFIEER] In Windows PowerShell 5.1 zie je in oudere scripts vaak `[System.Collections.ArrayList]`. Microsoft raadt voor zowel PowerShell 5.1 als PowerShell 7+ `[System.Collections.Generic.List[T]]` aan omdat `ArrayList` bij `.Add()` standaard een indexgetal op de pipeline zet.

### Splatting en dynamische lijsten toepassen

Gebruik bij het definiëren van de hashtable het dollarteken (`$MailParams = @{...}`), maar roep deze bij de cmdlet aan met het apenstaartje (`@MailParams`):

```powershell safe
# 1. Snelle dynamische lijst aanmaken en vullen zonder +=
$ServerLijst = [System.Collections.Generic.List[string]]::new()
$ServerLijst.Add('SRV-01.contoso.local')
$ServerLijst.Add('SRV-02.contoso.local')

# 2. Hashtable opbouwen voor splatting
$CimParams = @{
    ComputerName = $ServerLijst
    ClassName    = 'Win32_OperatingSystem'
    ErrorAction  = 'Stop'
}

# Conditioneel extra parameter toevoegen aan dezelfde hashtable
$GebruikAlternatieveCreds = $false
if ($GebruikAlternatieveCreds) {
    $CimParams['OperationTimeoutSec'] = 15
}

# 3. Cmdlet aanroepen met @ in plaats van $
Get-CimInstance @CimParams | Select-Object PSComputerName, Caption, LastBootUpTime
```

Je kunt splatting ook positioneel inzetten met een array (`$Argumenten = @('C:\Logs', '*.log')` en `Get-ChildItem @Argumenten`), wat handig is bij het aanroepen van externe CLI-tools.

## Voorbeeld

Onderstaand script gebruikt een lookup-hashtable met afdelingslocaties en past splatting toe voor een netwerktest naar beheerservers:

```powershell safe
$LocatieMap = @{
    '10.20.10.5'  = 'Datacenter-Noord (SRV-01)'
    '10.20.10.12' = 'Uitwijk-Zuid (SRV-02)'
}

foreach ($IpAdres in $LocatieMap.Keys) {
    $TestParams = @{
        ComputerName     = $IpAdres
        Port             = 445
        InformationLevel = 'Quiet'
        WarningAction    = 'SilentlyContinue'
    }
    $Bereikbaar = Test-NetConnection @TestParams
    "{0,-14} | {1,-26} | SMB_Open={2}" -f $IpAdres, $LocatieMap[$IpAdres], $Bereikbaar
}
```

Uitvoer op de beheerwerkplek:

```text output
10.20.10.5     | Datacenter-Noord (SRV-01)  | SMB_Open=True
10.20.10.12    | Uitwijk-Zuid (SRV-02)      | SMB_Open=False
```

## Veelvoorkomende fouten

- **`$Params` typen in plaats van `@Params` bij de cmdlet**: De cmdlet ontvangt dan één `Hashtable`-object op de eerste positionele parameter in plaats van losse benoemde parameters, wat leidt tot `Cannot convert 'System.Collections.Hashtable' to the type 'System.String'`.
- **Arrays uitbreiden met `+=` in grote `foreach`-lussen**: Elke iteratie maakt een compleet nieuwe array in het geheugen aan; bij 10.000 AD-gebruikers vertraagt je script van milliseconden naar minuten.
- **Switch-parameters verkeerd meegeven in splatting**: Zet in een splatting-hashtable altijd `Confirm = $false` of `Force = $true` en laat de waarde nooit leeg.
- **Sleutelnamen spellen die niet exact overeenkomen met de cmdlet-parameter**: Controleer met `Get-Help <Cmdlet> -Parameter *` de exacte parameternaam.

## Controle achteraf

Controleer het type van je opgebouwde collectie en valideer of alle beoogde sleutels aanwezig zijn voordat je een wijzigende cmdlet uitvoert:

```powershell safe
$CimParams.GetType().FullName
$CimParams.Keys
```

---
id: powershell-pscustomobject-rapporten-bouwen
title: PowerShell PSCustomObject en gestructureerde rapporten bouwen
category: automatisering
subcategory: powershell
description: Gegevens uit meerdere bronnen combineren in één PSCustomObject en foutloos exporteren naar CSV, JSON of HTML-rapporten.
kind: script
platform: Platformonafhankelijk (PowerShell 5.1 / PowerShell 7+)
difficulty: gemiddeld
tech: [PowerShell, CSV, JSON, HTML]
tags: [powershell, pscustomobject, export-csv, convertto-html, convertto-json, rapportage, audit, inventarisatie, objecten, pipeline]
wp: [B1-K1-W2, B1-K2-W1, P2-K2-W2]
related: [powershell-pipeline-objects-select-where, powershell-splatting-hashtables-arrays, powershell-rest-json, powershell-active-directory-bulk-onderhoud]
status: official
errorcodes: []
source: Microsoft Learn PowerShell Object Creation | https://learn.microsoft.com/en-us/powershell/scripting/learn/deep-dives/everything-about-pscustomobject | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je systeemgegevens uit verschillende cmdlets combineert (zoals OS-versie, vrije schijfruimte en netwerkconfiguratie), geven losse tekstregels met `Write-Host` geen bruikbare data voor vervolgstappen. Met `[PSCustomObject]` bundel je eigenschappen in echte PowerShell-objecten die je direct kunt filteren, sorteren en exporteren naar CSV, JSON of HTML.

## Exportformaten en objectopbouw

De type-accelerator `[PSCustomObject]@{ ... }` behoudt automatisch de exacte volgorde waarin jij de eigenschappen opschrijft:

| Cmdlet | Uitvoerdoel | Belangrijke aandachtspunten |
| :--- | :--- | :--- |
| `Export-Csv` | Excel, ticketing-import, BI-tools | Gebruik `-NoTypeInformation` (in PS 5.1 verplicht) en `-Delimiter ';'` voor Nederlandse Excel-instellingen |
| `ConvertTo-Json` | REST API's, logging, archief | Geef `-Depth 5` mee als je geneste objecten hebt (standaarddiepte is slechts 2) |
| `ConvertTo-Html` | Dagelijkse beheerrapporten per mail | Gebruik `-Fragment` om losse tabellen te combineren met een eigen CSS-header (`-Head`) |
| `Out-GridView` | Interactieve filtering op beheer-pc | Alleen beschikbaar met grafische schil (Windows of module `Microsoft.PowerShell.ConsoleGuiTools`) |

> [!VERIFIEER] In Windows PowerShell 5.1 schrijft `Export-Csv` zonder `-NoTypeInformation` standaard een `#TYPE System.Management.Automation.PSCustomObject` regel bovenaan en gebruikt het standaard `ASCII` of `ANSI` encoding. Geef in gemengde omgevingen altijd expliciet `-Encoding UTF8` en `-NoTypeInformation` mee.

### Gecombineerd inventarisatiescript bouwen

Wijs een `foreach`-lus direct toe aan een variabele (`$Rapport = foreach (...)`) zodat PowerShell de uitvoer snel via de pipeline verzamelt zonder trage array-kopieën:

```powershell safe
$Servers = @('SRV-01.contoso.local', 'SRV-02.contoso.local')

$Rapport = foreach ($Server in $Servers) {
    $OsInfo   = Get-CimInstance -ComputerName $Server -ClassName Win32_OperatingSystem
    $DiskInfo = Get-CimInstance -ComputerName $Server -ClassName Win32_LogicalDisk -Filter "DeviceID='C:'"

    [PSCustomObject]@{
        Servernaam   = $Server
        OS           = $OsInfo.Caption
        LaatsteBoot  = $OsInfo.LastBootUpTime.ToString('yyyy-MM-dd HH:mm')
        C_Totaal_GB  = [math]::Round($DiskInfo.Size / 1GB, 1)
        C_Vrij_GB    = [math]::Round($DiskInfo.FreeSpace / 1GB, 1)
        Status       = if (($DiskInfo.FreeSpace / $DiskInfo.Size) -lt 0.15) { 'KRITIEK' } else { 'OK' }
    }
}

# Exporteren naar CSV voor Nederlandse Excel en naar HTML-bestand
$Rapport | Export-Csv -Path 'C:\Rapporten\ServerStatus.csv' -Delimiter ';' -NoTypeInformation -Encoding UTF8

$Css = '<style>table{border-collapse:collapse;font-family:Segoe UI,sans-serif;} th,td{border:1px solid #ccc;padding:6px 10px;}</style>'
$Rapport | ConvertTo-Html -Head $Css -Title 'Dagelijkse Servercontrole' | Set-Content -Path 'C:\Rapporten\ServerStatus.html' -Encoding UTF8
```

## Voorbeeld

Wanneer je `$Rapport | Format-Table -AutoSize` op de console bekijkt na het draaien van bovenstaande inventarisatie tegen twee testservers:

```text output
Servernaam           OS                                  LaatsteBoot      C_Totaal_GB C_Vrij_GB Status
----------           --                                  -----------      ----------- --------- ------
SRV-01.contoso.local Microsoft Windows Server 2022 Datacenter 2026-11-18 03:14        79.5      42.8 OK
SRV-02.contoso.local Microsoft Windows Server 2022 Standard   2026-11-02 22:05        59.5       6.2 KRITIEK
```

## Veelvoorkomende fouten

- **`Format-Table` vóór `Export-Csv` in de pipeline zetten**: `Format-*` cmdlets zetten je data om in interne opmaakobjecten voor het scherm; je CSV bevat dan alleen waardeloze `ClassId2e4f51ef...` kolommen. Gebruik `Format-*` uitsluitend voor scherminspectie helemaal aan het einde.
- **Ongelijke eigenschappen per object uitsturen**: `Export-Csv` en `Format-Table` bepalen de kolomkoppen op basis van het allereerste object in de collectie. Mist object 1 een veld dat object 2 wel heeft, dan verdwijnt die kolom volledig uit het CSV-bestand.
- **Arrays binnen een eigenschap direct naar CSV schrijven**: Een eigenschap met meerdere IP-adressen verschijnt in CSV als `System.Object[]`. Voeg dergelijke waarden eerst samen met `($NetAdapter.IPAddress -join ', ')`.
- **Spaties of vreemde tekens gebruiken in eigenschapsnamen**: Houd sleutelnamen strak (`C_Vrij_GB` in plaats van `Vrije ruimte (GB)`) zodat je ze later zonder aanhalingstekens kunt aanspreken in `Where-Object`.

## Controle achteraf

Verifieer direct na export of het CSV-bestand geldige rijen en kolomkoppen heeft door de eerste regels ruw én geïmporteerd te controleren:

```powershell safe
Get-Content -Path 'C:\Rapporten\ServerStatus.csv' -TotalCount 5
Import-Csv -Path 'C:\Rapporten\ServerStatus.csv' -Delimiter ';' | Where-Object Status -eq 'KRITIEK'
```

---
id: powershell-classes-enums-validatie
title: PowerShell classes, enums en parameter-validatie
category: automatisering
subcategory: powershell
description: Betrouwbare beheerscripts en functies schrijven met parameter-attributen zoals ValidateSet, enums en lichte PowerShell-classes.
kind: concept
platform: Platformonafhankelijk (PowerShell 5.1 / PowerShell 7+)
difficulty: gevorderd
tech: [PowerShell, PowerShell 7, Windows PowerShell]
tags: [powershell, validateset, validatepattern, enum, class, cmdletbinding, parameter-validatie, input-validation, functies, typeveiligheid]
wp: [B1-K1-W2, P2-K2-W2]
related: [powershell-basis, powershell-foutafhandeling-try-catch, powershell-pscustomobject-rapporten-bouwen, powershell-splatting-hashtables-arrays]
status: official
errorcodes: []
source: Microsoft Learn PowerShell Functions Advanced Parameters | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_functions_advanced_parameters | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beheerscripts die accounts aanmaken, VLAN's wijzigen of servers herstarten mogen nooit halverwege vastlopen op een typefout in de invoer. Met **parameter-validatie**, **enums** en **PowerShell-classes** dwing je aan de voordeur van een functie of script geldige waarden af en krijg je direct automatische tab-completion op de commandline.

## Validatie-attributen, enums en classes

PowerShell controleert parameter-attributen nog vóór de eerste regel code in het functieblok wordt uitgevoerd:

| Mechanisme | Voorbeeld | Wat het afdwingt |
| :--- | :--- | :--- |
| `[Parameter(Mandatory)]` | Verplichte parameter | Weigert uitvoering als waarde ontbreekt en vraagt interactief om invoer |
| `[ValidateSet(...)]` | `[ValidateSet('Prod','Test','Acc')]` | Alleen exact opgegeven keuzes toegestaan + automatische tab-aanvulling |
| `[ValidatePattern(...)]` | `[ValidatePattern('^SRV-\d{2}$')]` | Invoer moet voldoen aan een reguliere expressie (bijv. naamgevingsconventie) |
| `[ValidateRange(a,b)]` | `[ValidateRange(1, 4094)]` | Numerieke waarde moet binnen de onder- en bovengrens vallen (zoals VLAN-ID) |
| `[ValidateScript({...})]` | `[ValidateScript({ Test-Path $_ })]` | Voert eigen testcode uit; geeft foutmelding zodra het scriptblok `$false` teruggeeft |
| `enum` | `enum Omgeving { Ontwikkel; Test; Prod }` | Herbruikbare keuzelijst over meerdere functies en classes heen |
| `class` | `class ServerNode { [string]$Hostnaam }` | Vaste blauwdruk met getypeerde eigenschappen, constructors en eigen methoden |

> [!VERIFIEER] Het optionele sleutelwoord `ErrorMessage = '...'` binnen `[ValidatePattern()]` en `[ValidateScript()]` werkt uitsluitend in PowerShell 6.0 en hoger; in Windows PowerShell 5.1 veroorzaakt die extra eigenschap een parserfout.

### Geavanceerde functie met enum en class

```powershell safe
enum OmgevingType {
    Ontwikkel
    Acceptatie
    Productie
}

class BeheerSysteem {
    [string]$Naam
    [string]$IPv4
    [OmgevingType]$Omgeving

    BeheerSysteem([string]$Naam, [string]$IPv4, [OmgevingType]$Omgeving) {
        $this.Naam     = $Naam.ToUpper()
        $this.IPv4     = $IPv4
        $this.Omgeving = $Omgeving
    }

    [string] ToLogRegel() {
        return "$($this.Naam) [$($this.Omgeving)] -> $($this.IPv4)"
    }
}

function New-BeheerRegistratie {
    [CmdletBinding()]
    param (
        [Parameter(Mandatory)]
        [ValidatePattern('^(SRV|SW|FW)-\d{2,3}$')]
        [string]$SysteemNaam,

        [Parameter(Mandatory)]
        [ValidateScript({ $_ -as [ipaddress] })]
        [string]$IpAdres,

        [Parameter()]
        [ValidateRange(1, 4094)]
        [int]$VlanId = 10,

        [Parameter(Mandatory)]
        [OmgevingType]$Omgeving
    )

    $Node = [BeheerSysteem]::new($SysteemNaam, $IpAdres, $Omgeving)
    Write-Verbose "VLAN $VlanId toegewezen aan $($Node.Naam)"
    return $Node
}
```

## Voorbeeld

Aanroep van de functie met eerst een geldige registratie en daarna een ongeldige servernaam die direct door `[ValidatePattern]` wordt tegengehouden:

```powershell safe
$Item = New-BeheerRegistratie -SysteemNaam 'SRV-01' -IpAdres '10.20.10.5' -VlanId 20 -Omgeving Productie
$Item.ToLogRegel()

New-BeheerRegistratie -SysteemNaam 'WEB01' -IpAdres '10.20.10.99' -Omgeving Test
```

Uitvoer op de console:

```text output
SRV-01 [Productie] -> 10.20.10.5
New-BeheerRegistratie: Cannot validate argument on parameter 'SysteemNaam'. The argument "WEB01" does not match the "^(SRV|SW|FW)-\d{2,3}$" pattern.
```

## Veelvoorkomende fouten

- **`[ValidateNotNullOrEmpty()]` vergeten bij optionele stringparameters**: Een lege string `""` passeert standaard een gewone `[string]$Naam` parameter als je geen extra validatie opneemt.
- **`return` vergeten in methoden van een PowerShell-class**: Anders dan in gewone PowerShell-functies stuurt een class-methode géén impliciete pipeline-uitvoer terug; in een class moet je expliciet `return $Waarde` schrijven.
- **Classes tijdens ontwikkeling in dezelfde sessie aanpassen**: PowerShell houdt geladen class-definities in het geheugen vast, vooral binnen modules (`Import-Module -Force` ververst classes niet altijd). Test class-wijzigingen in een verse `pwsh`-sessie.
- **`[ValidateScript]` laten slagen zonder boolean-resultaat**: Als het scriptblok `Out-Null` of geen waarde teruggeeft, evalueert PowerShell dit als `$false` en weigert het elke invoer.

## Controle achteraf

Controleer met `Get-Command` of de parametersets, types en validatie-attributen goed door PowerShell zijn geregistreerd:

```powershell safe
(Get-Command New-BeheerRegistratie).Parameters['SysteemNaam'].Attributes | Select-Object TypeId, RegexPattern
```

---
id: powershell-scheduled-jobs-runspaces-background
title: PowerShell achtergrondtaken, ThreadJobs en Windows Scheduled Tasks
category: automatisering
subcategory: powershell
description: Langlopende taken parallel uitvoeren met ThreadJobs of ForEach-Object -Parallel en periodiek inplannen via Task Scheduler.
kind: procedure
platform: Windows Server 2022/2025 / PowerShell 7+
difficulty: gevorderd
tech: [PowerShell, PowerShell 7, Windows Task Scheduler]
tags: [powershell, start-job, start-threadjob, foreach-object-parallel, runspaces, scheduled-task, achtergrondtaken, parallellisatie, automatisering, task-scheduler]
wp: [B1-K1-W2, B1-K3-W1, P2-K2-W2]
related: [powershell-remoting-invoke-command, powershell-foutafhandeling-try-catch, powershell-secrets-credentials, powershell-basis]
status: official
errorcodes: []
source: Microsoft Learn PowerShell About Jobs | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_jobs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Seriële scripts die honderd servers één voor één controleren duren onnodig lang, zeker wanneer enkele hosts niet reageren en op een time-out wachten. Met **achtergrondtaken (Jobs / ThreadJobs)** of **`ForEach-Object -Parallel`** voer je werk gelijktijdig uit, en met **`Register-ScheduledTask`** plan je onderhoudsscripts betrouwbaar in op Windows Server.

## Keuzetabel parallellisatie en scheduling

Niet elke achtergrondtechniek is even zuinig of beschikbaar in elke PowerShell-versie:

| Techniek | Beschikbaarheid | Snelheid / Overhead | Beste toepassing |
| :--- | :--- | :--- | :--- |
| `Start-Job` | PS 5.1 en PS 7+ | Traag (start per job een los `pwsh`/`powershell`-proces) | Zware isolatie voor een handvol langlopende losse taken |
| `Start-ThreadJob` | PS 7+ standaard (PS 5.1 via module `ThreadJob`) | Snel en licht (draait op runspace-threads binnen hetzelfde proces) | Tientallen onafhankelijke taken met `Wait-Job` en `Receive-Job` |
| `ForEach-Object -Parallel` | Uitsluitend PowerShell 7+ | Zeer snel (ingebouwde runspace-pool met `-ThrottleLimit`) | Honderden servers of API-calls tegelijk afwerken in een lus |
| `Invoke-Command -ComputerName` | PS 5.1 en PS 7+ (WinRM/SSH) | Zeer snel op afstand (standaard 32 hosts tegelijk) | Commando's direct op doelservers zelf laten uitvoeren |
| `Register-ScheduledTask` | Windows / Windows Server | Draait zelfstandig via OS Task Scheduler | Nachtelijke rapportages, opruimscripts en herhalend onderhoud |

> [!VERIFIEER] De oudere module `PSScheduledJob` (`Register-ScheduledJob`) werkt alleen in Windows PowerShell 5.1 en ontbreekt in PowerShell 7+. Gebruik voor moderne taken altijd de cmdlets uit de module `ScheduledTasks` (`New-ScheduledTaskAction`, `Register-ScheduledTask`) die een expliciete aanroep van `pwsh.exe` of `powershell.exe` starten.

### Parallel uitvoeren en taak registreren

Gebruik binnen `Start-ThreadJob` en `ForEach-Object -Parallel` altijd de scope-modifier `$using:Variabele` om variabelen uit het hoofdscript binnen het parallelle blok te lezen:

```powershell safe
# Parallelle controle in PowerShell 7+ met maximaal 10 gelijktijdige threads
$DoelHosts = @('SRV-01.contoso.local', 'SRV-02.contoso.local', 'SRV-03.contoso.local')
$Poort     = 5985

$Resultaten = $DoelHosts | ForEach-Object -Parallel {
    $HostNaam = $_
    $Open = Test-Connection -TargetName $HostNaam -TcpPort $using:Poort -TimeoutSeconds 2 -Quiet
    [PSCustomObject]@{
        Server    = $HostNaam
        WinRMOpen = $Open
        ThreadId  = [System.Threading.Thread]::CurrentThread.ManagedThreadId
    }
} -ThrottleLimit 10
```

Een script als nachtelijke Windows Scheduled Task onder het lokale `SYSTEM`-account of een gMSA registreren:

```powershell change admin
$Actie = New-ScheduledTaskAction -Execute 'C:\Program Files\PowerShell\7\pwsh.exe' `
    -Argument '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "C:\Scripts\NachtOnderhoud.ps1"'

$Trigger   = New-ScheduledTaskTrigger -Daily -At '02:30'
$Principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$Settings  = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries

Register-ScheduledTask -TaskName 'IT-NachtOnderhoud' -TaskPath '\Beheer\' `
    -Action $Actie -Trigger $Trigger -Principal $Principal -Settings $Settings -Force
```

## Voorbeeld

Uitvoering en ophalen van achtergrondtaken via `Start-ThreadJob` gevolgd door controle van de ingeplande taak op `SRV-01`:

```powershell safe
$Job = Start-ThreadJob -Name 'Check-LogMap' -ScriptBlock { Get-ChildItem 'C:\Logs' -Filter '*.log' | Measure-Object }
Wait-Job -Job $Job | Out-Null
Receive-Job -Job $Job | Select-Object Count
Get-ScheduledTask -TaskName 'IT-NachtOnderhoud' | Get-ScheduledTaskInfo | Select-Object TaskName, LastTaskResult, NextRunTime
```

Uitvoer op de server:

```text output
Count
-----
   14

TaskName          LastTaskResult NextRunTime
--------          -------------- -----------
IT-NachtOnderhoud              0 2026-12-02 02:30:00
```

## Veelvoorkomende fouten

- **`$Variabele` rechtstreeks aanspreken in een parallel blok zonder `$using:`**: Elke thread of job heeft een eigen geïsoleerde sessie; zonder `$using:Poort` is de variabele leeg (`$null`).
- **Niet-threadsafe objecten tegelijk vanuit meerdere threads aanpassen**: Schrijf nooit vanuit `ForEach-Object -Parallel` tegelijk met `Add-Content` naar hetzelfde logbestand of naar een standaard hashtable; geef objecten terug naar de variabele vóór de lus en log daarna op één plek.
- **`-NonInteractive` en `-NoProfile` weglaten bij Scheduled Tasks**: Als een script om bevestiging vraagt in sessie 0, blijft `pwsh.exe` eindeloos hangen tot de taak-timeout verloopt (`LastTaskResult` wordt `267009` / `0x41301`).
- **`Receive-Job` twee keer aanroepen zonder `-Keep`**: Standaard leegt de eerste `Receive-Job` de uitvoerbuffer van de job en geeft een tweede aanroep niets terug; ruim afgeronde jobs daarna op met `Remove-Job`.

## Controle achteraf

Controleer de laatste runstatus van een geplande taak (`LastTaskResult = 0` betekent foutloos afgerond) en bekijk of er geen achtergebleven jobs in je huidige sessie hangen:

```powershell safe
Get-ScheduledTask -TaskPath '\Beheer\' | Get-ScheduledTaskInfo | Format-Table TaskName, LastRunTime, LastTaskResult, NextRunTime
Get-Job
```

---
id: powershell-graph-api-automatisering-basis
title: Microsoft Graph PowerShell SDK basis voor cloud-automatisering
category: automatisering
subcategory: powershell
description: Verbinding maken met Microsoft Entra ID en Microsoft 365 via de Microsoft.Graph PowerShell SDK voor rapportages en beheer.
kind: procedure
platform: Platformonafhankelijk (PowerShell 7+ / Microsoft 365 / Entra ID)
difficulty: gemiddeld
tech: [PowerShell 7, Microsoft Graph, Microsoft Entra ID, Microsoft 365]
tags: [powershell, microsoft-graph, mggraph, connect-mggraph, entra-id, azure-ad, m365, app-registration, least-privilege, scopes, cloud-automatisering]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W2]
related: [powershell-rest-json, powershell-secrets-credentials, powershell-pscustomobject-rapporten-bouwen, powershell-active-directory-bulk-onderhoud]
status: official
errorcodes: []
source: Microsoft Graph PowerShell SDK Documentation | https://learn.microsoft.com/en-us/powershell/microsoftgraph/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De verouderde modules `MSOnline` en `AzureAD` zijn vervangen door de **Microsoft Graph PowerShell SDK** (`Microsoft.Graph`). Je gebruikt deze SDK om gebruikers, groepen, licenties en Intune-apparaten in Microsoft Entra ID en Microsoft 365 veilig via het *least privilege*-principe op te vragen of onbeheerd te automatiseren met certificaatauthenticatie.

## Verbindingsmethoden en rechten (Scopes)

Microsoft Graph scheidt interactief beheer (*Delegated permissions*) strikt van onbeheerde achtergrondscripts (*Application permissions*):

| Scenario | Authenticatiemethode | Voorbeeldrechten (Scopes / Roles) | Gebruik |
| :--- | :--- | :--- | :--- |
| Interactief door beheerder | `Connect-MgGraph -Scopes ...` | `User.Read.All`, `Group.ReadWrite.All` | Ad-hoc controles en wijzigingen onder jouw eigen Entra-account |
| Onbeheerd script / Scheduled Task | App Registration + Certificaat (`-CertificateThumbprint`) | Application permission `User.Read.All` + Admin Consent | Nachtelijke rapportages en synchronisaties zonder MFA-prompt |
| Azure Automation / Azure VM | Managed Identity (`-Identity`) | Toegekende Graph App Role op de Managed Identity | Cloud-native runbooks zonder opgeslagen geheimen of certificaten |

> [!VERIFIEER] Installeer op servers bij voorkeur alleen de benodigde submodules (zoals `Microsoft.Graph.Authentication`, `Microsoft.Graph.Users` en `Microsoft.Graph.Groups`) in plaats van de volledige metapackage `Microsoft.Graph`. De volledige bundel bevat duizenden cmdlets en vertraagt zowel installatie als geheugengebruik aanzienlijk.

### Installeren, verbinden en efficiënt opvragen

`Get-MgUser` haalt uit prestatie-overwegingen standaard maar een beperkt aantal eigenschappen en 100 resultaten per pagina op. Geef daarom altijd expliciet `-All` en `-Property` mee:

```powershell safe
# 1. Alleen benodigde submodules installeren voor huidige gebruiker
Install-Module Microsoft.Graph.Authentication, Microsoft.Graph.Users -Scope CurrentUser -Repository PSGallery

# 2. Interactief aanmelden met minimale leesrechten
Connect-MgGraph -Scopes 'User.Read.All', 'AuditLog.Read.All' -NoWelcome

# 3. Onbeheerd aanmelden (voorbeeld voor server-automatisering met certificaat)
# Connect-MgGraph -ClientId '11111111-2222-3333-4444-555555555555' `
#     -TenantId 'contoso.onmicrosoft.com' -CertificateThumbprint 'A1B2C3D4E5F6...' -NoWelcome

# 4. Gebruikers met specifieke eigenschappen server-side filteren en volledig ophalen
$GraphUsers = Get-MgUser -All `
    -Filter "accountEnabled eq true and userType eq 'Member'" `
    -Property DisplayName, UserPrincipalName, Department, SignInActivity |
    Select-Object DisplayName, UserPrincipalName, Department, @{
        Name       = 'LaatsteLogin'
        Expression = { $_.SignInActivity.LastSignInDateTime }
    }
```

Sluit een beheersessie na afloop netjes af met `Disconnect-MgGraph` zodat het gecachte toegangstoken wordt verwijderd.

## Voorbeeld

Controleren van de actieve Graph-context en het opvragen van de actieve leden in de afdeling IT van tenant `contoso.onmicrosoft.com`:

```powershell safe
Get-MgContext | Select-Object Account, TenantId, AuthType, Scopes
$GraphUsers | Where-Object Department -eq 'IT-Beheer' | Format-Table -AutoSize
```

Uitvoer op de beheerwerkplek:

```text output
Account                 TenantId                             AuthType  Scopes
-------                 --------                             --------  ------
admin@contoso.nl        9a8b7c6d-1234-4abc-9def-001122334455 Delegated {AuditLog.Read.All, User.Read.All}

DisplayName    UserPrincipalName         Department LaatsteLogin
-----------    -----------------         ---------- ------------
Sanne de Vries s.devries@contoso.nl      IT-Beheer  2026-12-01 08:12:44
Milan Bakker   m.bakker@contoso.nl       IT-Beheer  2026-11-29 16:45:10
```

## Veelvoorkomende fouten

- **`-Property` vergeten en denken dat een veld in Entra ID leeg is**: Velden zoals `Department`, `AssignedLicenses` en `SignInActivity` zijn in `Get-MgUser` standaard `$null` tenzij je ze expliciet in `-Property` opvraagt.
- **`-All` vergeten bij grote omgevingen**: Zonder `-All` retourneert de Graph API alleen de eerste pagina (vaak 100 objecten), waardoor je rapportage stilzwijgend incompleet is.
- **Client Secrets hardcoden in `.ps1`-bestanden**: Gebruik voor onbeheerde scripts een X.509-certificaat in de Windows Certificate Store of een Managed Identity in plaats van een platte-tekst Client Secret.
- **Lokaal filteren met `Where-Object` voordat server-side `-Filter` is gebruikt**: Bij 15.000 gebruikers eerst alles downloaden kost veel tijd en kan tegen API-throttling (`HTTP 429 Too Many Requests`) aanlopen; gebruik voor geavanceerde OData-filters `-ConsistencyLevel eventual -CountVariable Aantal`.

## Controle achteraf

Controleer met `Find-MgGraphCommand` welke minimale rechten een specifieke cmdlet nodig heeft en controleer na `Disconnect-MgGraph` of de sessie echt gesloten is:

```powershell safe
Find-MgGraphCommand -Command Get-MgUser | Select-Object -First 1 -ExpandProperty Permissions | Select-Object Name, IsAdmin
Disconnect-MgGraph
Get-MgContext
```

---
id: powershell-active-directory-bulk-onderhoud
title: PowerShell Active Directory bulk-onderhoud en levenscyclusbeheer
category: automatisering
subcategory: powershell
description: Veilig bulk-aanpassingen, CSV-imports en opschoning van inactieve accounts uitvoeren in Active Directory met WhatIf en foutafhandeling.
kind: procedure
platform: Windows Server 2022/2025 (Active Directory Domain Services)
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Windows Server, CSV]
tags: [powershell, active-directory, get-aduser, set-aduser, new-aduser, search-adaccount, bulk-import, inactieve-accounts, whatif, lifecycle, rsats]
wp: [B1-K1-W2, B1-K2-W1, P2-K2-W2]
related: [powershell-splatting-hashtables-arrays, powershell-pscustomobject-rapporten-bouwen, powershell-foutafhandeling-try-catch, powershell-graph-api-automatisering-basis]
status: official
errorcodes: []
source: Microsoft Learn ActiveDirectory PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig tientallen nieuwe medewerkers aanmaken, afdelingsnamen corrigeren of verlopen stagiair-accounts uitschakelen is tijdrovend en foutgevoelig. Met de module **`ActiveDirectory`** automatiseer je bulk-mutaties vanuit gecontroleerde CSV-bestanden en spoor je verouderde gebruikers- en computeraccounts op met ingebouwde `-WhatIf` beveiliging.

## Veelgebruikte AD-cmdlets voor bulkbeheer

Beperk bij elke zoekopdracht de scope met `-SearchBase` (specifieke OU) en gebruik altijd `-Filter` in plaats van achteraf filteren met `Where-Object`:

| Cmdlet | Kerntaak | Belangrijke parameters voor veilig bulkwerk |
| :--- | :--- | :--- |
| `Get-ADUser` | Gebruikers zoeken en uitlezen | `-Filter`, `-SearchBase`, `-Properties` (alleen benodigde attributen, nooit `*`) |
| `New-ADUser` | Nieuwe accounts uit HR-CSV aanmaken | `-SamAccountName`, `-UserPrincipalName`, `-Path`, `-AccountPassword`, `-WhatIf` |
| `Set-ADUser` | Attributen zoals afdeling of manager wijzigen | `-Identity`, `-Department`, `-Title`, `-Replace @{...}`, `-PassThru`, `-WhatIf` |
| `Search-ADAccount` | Inactieve, verlopen of vergrendelde accounts vinden | `-AccountInactive`, `-TimeSpan`, `-UsersOnly`, `-ComputersOnly` |
| `Disable-ADAccount` / `Move-ADObject` | Accounts deactiveren en naar quarantaine-OU verplaatsen | `-Identity`, `-TargetPath`, `-Confirm:$false`, `-WhatIf` |

> [!VERIFIEER] De `ActiveDirectory`-module vereist op beheerwerkplekken het optionele Windows-onderdeel **RSAT: Active Directory Domain Services and Lightweight Directory Services Tools** (`Add-WindowsCapability -Online -Name Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0`) en communiceert standaard via AD Web Services (TCP-poort `9389`) met een Domain Controller.

### Veilige CSV-bulkupdate en inactiviteitscontrole

Test élke bulk-wijziging eerst met `-WhatIf` en log zowel geslaagde als mislukte regels met `try/catch`:

```powershell change admin
Import-Module ActiveDirectory

# 1. Bulk-update van afdeling en functie vanuit een gecontroleerde HR-export
$Wijzigingen = Import-Csv -Path 'C:\Beheer\HR-Mutaties.csv' -Delimiter ';'

foreach ($Rij in $Wijzigingen) {
    try {
        $UpdateParams = @{
            Identity    = $Rij.SamAccountName
            Department  = $Rij.NieuweAfdeling
            Title       = $Rij.NieuweFunctie
            Description = "Bijgewerkt via script op $(Get-Date -Format 'yyyy-MM-dd')"
            ErrorAction = 'Stop'
            WhatIf      = $true   # Verwijder of zet op $false na controle van de proefrun!
        }
        Set-ADUser @UpdateParams
    }
    catch {
        Write-Warning "Fout bij $($Rij.SamAccountName): $($_.Exception.Message)"
    }
}

# 2. Gebruikersaccounts vinden in specifieke OU die 90+ dagen niet hebben ingelogd
$Drempel = New-TimeSpan -Days 90
$Inactief = Search-ADAccount -AccountInactive -TimeSpan $Drempel -UsersOnly `
    -SearchBase 'OU=Medewerkers,DC=contoso,DC=local' |
    Where-Object Enabled -eq $true
```

## Voorbeeld

Proefrun van het opsporen en met `-WhatIf` deactiveren van langdurig inactieve accounts vanaf beheerserver `SRV-01.contoso.local` tegen domein `contoso.local`:

```powershell safe
$Inactief | Select-Object Name, SamAccountName, LastLogonDate | Format-Table -AutoSize
$Inactief | Disable-ADAccount -WhatIf
```

Uitvoer op de console:

```text output
Name           SamAccountName LastLogonDate
----           -------------- -------------
Jeroen Peters  j.peters       2026-07-14 09:21:03
Stagiair ICT   stagiair02     2026-06-30 16:58:40

What if: Performing the operation "Set" on target "CN=Jeroen Peters,OU=Medewerkers,DC=contoso,DC=local".
What if: Performing the operation "Set" on target "CN=Stagiair ICT,OU=Medewerkers,DC=contoso,DC=local".
```

## Veelvoorkomende fouten

- **`Get-ADUser -Filter * -Properties *` zonder `-SearchBase` draaien**: Alle ~100+ attributen (inclusief certificaten en groepslidmaatschappen) voor het hele domein ophalen belast de Domain Controller zwaar en vult het werkgeheugen onnodig.
- **Service-accounts per ongeluk meenemen bij inactiviteitsopschoning**: Sluit altijd OU's met service-accounts uit via een specifieke `-SearchBase` voor medewerkers en verplaats gedeactiveerde accounts eerst 30 dagen naar een quarantaine-OU in plaats van direct `Remove-ADUser` te gebruiken.
- **Variabelen verkeerd quoten binnen `-Filter`**: Gebruik string-expressies zoals `-Filter "Department -eq '$Afdeling'"` en zet nooit een volledig scriptblok `{ $_.Department -eq ... }` met `$_` in `-Filter`.
- **Lege CSV-cellen doorgeven aan `Set-ADUser`**: Een lege string `""` bij `-Department ""` geeft een AD-foutmelding; gebruik `-Clear Department` als een attribuut bewust gewist moet worden.

## Controle achteraf

Controleer na het daadwerkelijk uitvoeren van de wijziging op één of meer steekproefaccounts of de attributen en het wijzigingstijdstip (`whenChanged`) kloppen op de Domain Controller:

```powershell safe
Get-ADUser -Identity 'j.peters' -Properties Department, Title, Enabled, whenChanged |
    Select-Object SamAccountName, Enabled, Department, Title, whenChanged
```
