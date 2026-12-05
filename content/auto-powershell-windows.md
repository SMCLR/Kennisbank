---
id: powershell-register-objectevent-filesystemwatcher
title: Mappen bewaken met Register-ObjectEvent en FileSystemWatcher
category: automatisering
subcategory: Event-gestuurde taken
description: Met een .NET FileSystemWatcher en Register-ObjectEvent reageer je direct op nieuwe, gewijzigde of verwijderde bestanden in een map, in plaats van te pollen met een geplande taak.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, .NET, Windows]
tags: [Register-ObjectEvent, FileSystemWatcher, Unregister-Event, Get-EventSubscriber, map bewaken, folder watcher, file watcher, event-gestuurd, event driven, Created, Changed, Renamed, inbox verwerken, bestand verschijnt]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-pipeline-objects-select-where, powershell-foutafhandeling-try-catch, geplande-taak-powershell]
status: unverified
source: Microsoft Learn - Register-ObjectEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/register-objectevent | unverified | niet live gecontroleerd
---
## Doel

Een script laten reageren op een gebeurtenis in plaats van elke minuut te kijken of er iets veranderd is. Met de .NET-klasse `System.IO.FileSystemWatcher` meldt Windows zelf dat een bestand is aangemaakt, gewijzigd, hernoemd of verwijderd. `Register-ObjectEvent` koppelt zo'n .NET-gebeurtenis aan een scriptblok.

## Wanneer gebruik je dit?

- Een applicatie of collega legt CSV-bestanden in een inbox-map en je wilt ze direct verwerken.
- Je wilt een melding of logregel zodra iemand een bestand in een gevoelige map verwijdert of hernoemt.
- Je test of een export-job daadwerkelijk een bestand aflevert.

Voor een eenvoudige dagelijkse taak is een geplande taak beter. Een watcher draait alleen zolang de PowerShell-sessie bestaat.

## Commando's

Watcher aanmaken, gebeurtenis koppelen en de abonnementen controleren. De map `C:\Inbox` is een voorbeeld; het script maakt zelf geen bestanden aan.

```powershell change
$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = 'C:\Inbox'
$watcher.Filter = '*.csv'
$watcher.IncludeSubdirectories = $false
$watcher.EnableRaisingEvents = $true

$action = {
    $pad  = $Event.SourceEventArgs.FullPath
    $type = $Event.SourceEventArgs.ChangeType
    Add-Content -Path 'C:\Logs\inbox-watch.log' -Value "$(Get-Date -Format s) $type $pad"
}

Register-ObjectEvent -InputObject $watcher -EventName Created -SourceIdentifier InboxCreated -Action $action
```

Lopende abonnementen en bijbehorende jobs bekijken (alleen lezen):

```powershell safe
Get-EventSubscriber
Get-Job
```

Opruimen als je klaar bent. Vergeet dit niet, anders blijft de watcher in je sessie hangen.

```powershell change
Unregister-Event -SourceIdentifier InboxCreated
$watcher.EnableRaisingEvents = $false
$watcher.Dispose()
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Filter` | bestandsmasker zoals `*.csv`; slechts een filter per watcher |
| `IncludeSubdirectories` | ook submappen bewaken |
| `EventName` | `Created`, `Changed`, `Deleted`, `Renamed` of `Error` |
| `SourceIdentifier` | zelfgekozen naam waarmee je het abonnement later opruimt |
| `-Action` | scriptblok dat bij elke gebeurtenis draait; gebruikt `$Event`, `$EventArgs` en `$Sender` |

## Voorbeeld

De boekhouding legt dagelijks `export-20261201.csv` in `C:\Inbox`. Na het koppelen staat in `C:\Logs\inbox-watch.log` een regel per nieuw bestand.

```text output
2026-12-01T08:03:12 Created C:\Inbox\export-20261201.csv
```

## Veelvoorkomende fouten

- Het script eindigt en de watcher verdwijnt: het abonnement leeft alleen in de sessie. Draai het in een blijvende sessie of kies voor een geplande taak.
- Het `Created`-event komt vaak voordat het bestand klaar is met schrijven. Probeer het bestand in de actie te openen met een korte retry en verwerk het pas als dat lukt.
- Een bestand kan meerdere `Changed`-events geven bij een enkele opslag. Dedupliceer op pad en tijd.
- De actie schrijft naar het scherm met `Write-Host`: die uitvoer zie je niet in de console omdat de actie als job draait. Schrijf naar een logbestand.
- Bij een netwerkshare kan de watcher gebeurtenissen missen na een verbindingsonderbreking; gebruik de `Error`-gebeurtenis of een periodieke controle als vangnet.

## Controle achteraf

Leg een testbestand in de map en controleer de logregel. Voer daarna `Get-EventSubscriber` uit: na `Unregister-Event` moet de lijst leeg zijn voor jouw `SourceIdentifier`.

> [!LET OP] Het scriptblok krijgt een eigen scope. Variabelen uit je sessie zijn er niet vanzelf; geef ze mee met `-MessageData` en lees ze als `$Event.MessageData`.

> [!TIP] Wil je dat de verwerking een herstart overleeft, gebruik dan een geplande taak die elke paar minuten de map leest. Dat is minder reactief maar robuuster.

---
id: powershell-register-cimindicationevent-wmi-events
title: Reageren op systeemgebeurtenissen met Register-CimIndicationEvent
category: automatisering
subcategory: Event-gestuurde taken
description: Met WQL-eventqueries en Register-CimIndicationEvent reageer je op het starten van processen, het aansluiten van een USB-schijf en andere WMI-gebeurtenissen, en herken je permanente WMI-abonnementen.
kind: concept
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, CIM, WMI, Windows]
tags: [Register-CimIndicationEvent, WMI events, CIM indication, __InstanceCreationEvent, Win32_VolumeChangeEvent, WQL, WITHIN, proces gestart, USB aangesloten, Wait-Event, root subscription, permanent event subscription, persistentie]
wp: [P2-K1-W2, B1-K3-W1]
related: [powershell-cim-wmi-systeeminventaris, powershell-register-objectevent-filesystemwatcher, windows-event-7045-4698-nieuwe-service-taak]
status: unverified
source: Microsoft Learn - Register-CimIndicationEvent | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/register-cimindicationevent | unverified | niet live gecontroleerd
---
## Doel

WMI kan gebeurtenissen melden: een nieuw proces, een gewijzigde service, een nieuw volume. `Register-CimIndicationEvent` abonneert je PowerShell-sessie op zo'n gebeurtenis via een WQL-query. Zo bouw je een kleine monitor zonder te pollen.

## Wanneer gebruik je dit?

- Je wilt in een testomgeving weten wanneer een bepaald proces start.
- Je wilt loggen wanneer een verwisselbare schijf wordt aangesloten.
- Je onderzoekt of er een permanent WMI-abonnement op een systeem staat (detectie van persistentie).

## Commando's

Tijdelijk abonnement op het starten van `notepad.exe`. Het getal na `WITHIN` is het pollinginterval in seconden dat WMI gebruikt voor dit type gebeurtenis.

```powershell change
$query = "SELECT * FROM __InstanceCreationEvent WITHIN 5 WHERE TargetInstance ISA 'Win32_Process' AND TargetInstance.Name = 'notepad.exe'"
Register-CimIndicationEvent -Query $query -SourceIdentifier NotepadStart -Action {
    $p = $Event.SourceEventArgs.NewEvent.TargetInstance
    Add-Content -Path 'C:\Logs\proces-start.log' -Value "$(Get-Date -Format s) gestart: $($p.Name) PID $($p.ProcessId)"
}
```

Aansluiten van een volume (bijvoorbeeld een USB-stick). Bij `Win32_VolumeChangeEvent` staat `EventType` 2 voor het verschijnen van een apparaat.

```powershell change
Register-CimIndicationEvent -Query "SELECT * FROM Win32_VolumeChangeEvent WHERE EventType = 2" -SourceIdentifier UsbAansluiten -Action {
    Add-Content -Path 'C:\Logs\volume.log' -Value "$(Get-Date -Format s) volume aangesloten: $($Event.SourceEventArgs.NewEvent.DriveName)"
}
```

Abonnement verwijderen:

```powershell change
Unregister-Event -SourceIdentifier NotepadStart
Unregister-Event -SourceIdentifier UsbAansluiten
```

Permanente WMI-abonnementen opsporen (alleen lezen). Een legitiem systeem heeft er meestal weinig tot geen:

```powershell safe admin
Get-CimInstance -Namespace root\subscription -ClassName __EventFilter
Get-CimInstance -Namespace root\subscription -ClassName __EventConsumer
Get-CimInstance -Namespace root\subscription -ClassName __FilterToConsumerBinding
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-Query` | WQL-eventquery |
| `-Namespace` | standaard `root\cimv2`; permanente abonnementen staan in `root\subscription` |
| `WITHIN n` | pollinginterval in seconden voor intrinsic events zoals `__InstanceCreationEvent` |
| `ISA` | WQL-operator om op klasse te filteren |
| `-Action` | scriptblok; het resultaat staat in `$Event.SourceEventArgs.NewEvent` |
| `-SourceIdentifier` | naam voor `Unregister-Event` en `Wait-Event` |

## Voorbeeld

Je start `notepad.exe` na het registreren. Binnen vijf seconden staat er een logregel.

```text output
2026-12-01T09:14:07 gestart: notepad.exe PID 8124
```

## Veelvoorkomende fouten

- Zonder `WITHIN` bij een `__InstanceCreationEvent`-query meldt WMI een ongeldige query.
- Een te kleine `WITHIN` belast het systeem; kies 5 tot 30 seconden voor handmatige tests.
- De actie draait niet meer na het sluiten van de sessie. Dit is een tijdelijk abonnement.
- Het filter op `TargetInstance.Name` ontbreekt: je krijgt dan een gebeurtenis voor elk proces.

## Controle achteraf

Start het proces opnieuw en controleer het logbestand. Voer `Get-EventSubscriber` uit om te zien welke abonnementen nog actief zijn.

> [!WAARSCHUWING] Permanente WMI-abonnementen (filter, consumer en binding in `root\subscription`) worden ook door aanvallers gebruikt voor persistentie. Verwijder ze niet blind: onderzoek eerst wie ze heeft aangemaakt en leg ze vast voor het incident.

> [!VERIFIEER] Controleer de betekenis van de `EventType`-waarden van `Win32_VolumeChangeEvent` en het gedrag van `WITHIN` in de Microsoft-documentatie voor jouw Windows-versie.

---
id: geplande-taak-starten-bij-event-schtasks-onevent
title: Een geplande taak laten starten bij een gebeurtenis in het logboek
category: automatisering
subcategory: Event-gestuurde taken
description: Een taak koppelen aan een Windows-eventlog-gebeurtenis, met schtasks /sc onevent of met een event-trigger via PowerShell, zodat een script automatisch draait zodra een bepaald event verschijnt.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [Windows, Taakplanner, PowerShell, XPath]
tags: [schtasks, onevent, event trigger, eventtrigger, taak bij event, ec, mo, XPath, MSFT_TaskEventTrigger, Register-ScheduledTask, New-ScheduledTaskAction, Application Error, event 1000, taak starten bij gebeurtenis, on an event]
wp: [P2-K1-W2, B1-K3-W1]
related: [geplande-taak-powershell, windows-taakplanner-schtasks, windows-taakplanner-troubleshooting, event-viewer-get-winevent-wevtutil]
status: unverified
source: Microsoft Learn - schtasks create | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/schtasks-create | unverified | niet live gecontroleerd
---
## Doel

Een script laten draaien op het moment dat Windows een bepaalde gebeurtenis in een logboek schrijft, bijvoorbeeld een applicatiecrash of een service die stopt. De taakplanner heeft hiervoor het triggertype "Bij een gebeurtenis".

## Wanneer gebruik je dit?

- Bij een crash van een applicatie wil je automatisch een diagnosescript laten lopen of een melding sturen.
- Je wilt na een bepaalde systeemgebeurtenis een controle uitvoeren.
- Je wilt geen script dat continu draait of elke minuut het logboek leest.

## Commando's

Zoek eerst het exacte event: noteer logboek (kanaal), provider en event-ID. Voorbeeld: event 1000 van provider `Application Error` in het logboek `Application` (crash van een applicatie).

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName='Application'; ProviderName='Application Error'; Id=1000 } -MaxEvents 3 |
  Format-List TimeCreated, ProviderName, Id, Message
```

Taak aanmaken met `schtasks`. Het XPath-filter in `/mo` bepaalt welk event de taak start; `/ec` is het kanaal.

```cmd change admin
schtasks /create /tn "Beheer\CrashMelding" /tr "powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File C:\Scripts\crash-melding.ps1" /sc onevent /ec Application /mo "*[System[Provider[@Name='Application Error'] and EventID=1000]]" /ru SYSTEM
```

Dezelfde trigger via PowerShell. De cmdlet `New-ScheduledTaskTrigger` kent geen event-trigger, dus je maakt het triggerobject met de CIM-klasse van de Taakplanner:

```powershell change admin
$klasse  = Get-CimClass -ClassName MSFT_TaskEventTrigger -Namespace Root/Microsoft/Windows/TaskScheduler
$trigger = New-CimInstance -CimClass $klasse -ClientOnly
$trigger.Subscription = @'
<QueryList><Query Id="0" Path="Application"><Select Path="Application">*[System[Provider[@Name='Application Error'] and EventID=1000]]</Select></Query></QueryList>
'@
$trigger.Enabled = $true

$actie = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -File C:\Scripts\crash-melding.ps1'
Register-ScheduledTask -TaskName 'CrashMelding' -TaskPath '\Beheer' -Trigger $trigger -Action $actie -User 'SYSTEM' -RunLevel Highest
```

Taak testen en opruimen:

```powershell safe
Get-ScheduledTask -TaskPath '\Beheer\' | Get-ScheduledTaskInfo | Select-Object TaskName, LastRunTime, LastTaskResult
```

```powershell danger admin
Unregister-ScheduledTask -TaskName 'CrashMelding' -TaskPath '\Beheer\' -Confirm:$true
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `/sc onevent` | schema "bij gebeurtenis" |
| `/ec` | naam van het eventkanaal, zoals `Application`, `System` of een operationeel kanaal |
| `/mo` | XPath-filter dat het event selecteert |
| `/ru SYSTEM` | account waaronder de taak draait |
| `Subscription` | XML-queryfilter in het triggerobject (zelfde filter als in Event Viewer, tabblad XML) |

## Voorbeeld

Na een crash van een applicatie verschijnt event 1000. De taak `Beheer\CrashMelding` start en schrijft een logregel.

```text output
TaskName     LastRunTime          LastTaskResult
--------     -----------          --------------
CrashMelding 01-12-2026 10:41:05               0
```

## Veelvoorkomende fouten

- Het filter is te breed (bijvoorbeeld alleen `EventID=1000` zonder provider) en de taak start vaker dan bedoeld.
- Een verkeerde kanaalnaam in `/ec`: gebruik de naam uit Event Viewer (Eigenschappen van het logboek, "Volledige naam").
- De taak start wel, maar het script faalt omdat het onder `SYSTEM` andere rechten en een ander profiel heeft dan jij.
- Het script leest zelf het event niet in. De taak krijgt het event niet als parameter; zoek het laatste event met `Get-WinEvent` in het script.

## Controle achteraf

Genereer het event (of gebruik een testgebeurtenis), controleer `LastRunTime` en `LastTaskResult` en lees het logboek `Microsoft-Windows-TaskScheduler/Operational` als de taak niet start (daar moet het logboek wel zijn ingeschakeld).

> [!LET OP] Een taak die op een event start die hij zelf veroorzaakt, kan een lus vormen. Controleer dat jouw script geen nieuw event van hetzelfde type genereert.

---
id: powershell-get-winevent-eventdata-xml-uitlezen
title: Velden uit Windows-events halen met ToXml en EventData
category: automatisering
subcategory: Logboeken in scripts
description: Met Get-WinEvent en de XML-weergave van een event haal je betrouwbaar velden zoals gebruikersnaam, IP-adres en logontype uit het bericht, zonder tekst te parsen.
kind: script
platform: Windows 10/11, Windows Server, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, Windows, XML]
tags: [Get-WinEvent, ToXml, EventData, event XML, 4625, TargetUserName, IpAddress, LogonType, FilterXPath, FilterHashtable, Properties, event velden, veldnamen, mislukte aanmeldingen, parsen]
wp: [P2-K1-W2, B1-K3-W1]
related: [windows-eventlog-analyse-group-object, windows-security-event-ids-4624-4625, powershell-eventlog-rapport-script, event-viewer-get-winevent-wevtutil]
status: unverified
source: Microsoft Learn - Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd
---
## Doel

De `Message`-tekst van een event is een samengestelde tekst. Daaruit velden halen met reguliere expressies is fragiel en taalafhankelijk. Elk event heeft ook een XML-weergave met benoemde velden in `EventData`. Daarmee bouw je rapporten die op een Nederlandse en een Engelse Windows hetzelfde werken.

## Wanneer gebruik je dit?

- Je wilt van mislukte aanmeldingen (event 4625) de gebruiker en het bron-IP in een tabel.
- Je rapport mag niet breken als de taal of het formaat van het bericht verandert.
- Je wilt een veld gebruiken dat niet in de standaard eigenschappen van het eventobject staat.

## Commando's

Een event bekijken in XML om de veldnamen te zien (alleen lezen; voor het Security-logboek zijn verhoogde rechten nodig):

```powershell safe admin
(Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625 } -MaxEvents 1).ToXml()
```

Velden uitlezen en per event een object bouwen:

```powershell safe admin
$begin = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625; StartTime=$begin } -ErrorAction SilentlyContinue |
  ForEach-Object {
    $xml  = [xml]$_.ToXml()
    $data = @{}
    foreach ($d in $xml.Event.EventData.Data) { $data[$d.Name] = $d.'#text' }
    [pscustomobject]@{
      Tijd        = $_.TimeCreated
      Gebruiker   = $data['TargetUserName']
      Bronadres   = $data['IpAddress']
      Werkstation = $data['WorkstationName']
      LogonType   = $data['LogonType']
    }
  } | Sort-Object Tijd -Descending | Format-Table -AutoSize
```

Top bronadressen van mislukte aanmeldingen:

```powershell safe admin
# Vervolg op $resultaat = de objecten uit het vorige blok
$resultaat | Group-Object Bronadres | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `ToXml()` | geeft de volledige event-XML als tekst |
| `$xml.Event.EventData.Data` | lijst van `Data`-elementen met `Name` en tekstwaarde |
| `'#text'` | de eigenschap met de tekstinhoud van een XML-element in PowerShell |
| `-FilterHashtable` | snelle filtering aan de kant van het logboek: `LogName`, `Id`, `StartTime`, `EndTime`, `ProviderName`, `Level` |
| `-MaxEvents` | beperkt het aantal events |

## Voorbeeld

Op een domeincontroller zie je na een wachtwoordspray een lijst als deze (voorbeeldwaarden):

```text output
Tijd                 Gebruiker  Bronadres     Werkstation LogonType
----                 ---------  ---------     ----------- ---------
01-12-2026 10:41:05  administrator 192.168.10.77 PC-017     3
01-12-2026 10:41:04  jan.devries   192.168.10.77 PC-017     3
```

## Veelvoorkomende fouten

- `Get-WinEvent : No events were found that match the specified selection criteria.` Er zijn in de periode geen events: dat is geen echte fout. Vang dit af met `-ErrorAction SilentlyContinue`.
- Toegang geweigerd bij het Security-logboek: start PowerShell verhoogd of gebruik een account met leesrechten op het logboek.
- Een veldnaam bestaat niet voor dit event-ID; kijk altijd eerst naar `ToXml()` van een voorbeeldevent.
- Filteren met `Where-Object` op `Message` in plaats van met `-FilterHashtable` is erg traag op grote logboeken.

## Controle achteraf

Vergelijk het aantal rijen met het aantal events dat Event Viewer toont voor hetzelfde filter. Controleer een steekproef handmatig tegen de details van het event.

> [!INFO] De positie van velden in `$_.Properties[n]` verschilt per event-ID en soms per Windows-versie. Benoemde velden uit `EventData` zijn stabieler dan de index.

---
id: powershell-geplande-taken-exporteren-importeren-xml
title: Geplande taken exporteren en importeren via XML
category: automatisering
subcategory: Geplande taken
description: Een geplande taak met Export-ScheduledTask naar XML opslaan en op andere computers met Register-ScheduledTask -Xml terugzetten, voor reproduceerbare uitrol en back-up van taakdefinities.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [PowerShell, Windows, Taakplanner]
tags: [Export-ScheduledTask, Register-ScheduledTask, schtasks /query /xml, taak exporteren, taak importeren, taak back-up, task xml, taakdefinitie, uitrollen taak, geplande taak kopieren, Xml parameter]
wp: [B1-K2-W1, P2-K1-W2]
related: [geplande-taak-powershell, windows-taakplanner-schtasks, windows-taakplanner-troubleshooting, powershell-geplande-taken-inventariseren-status]
status: unverified
source: Microsoft Learn - Export-ScheduledTask | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/export-scheduledtask | unverified | niet live gecontroleerd
---
## Doel

Een geplande taak bestaat uit een definitie in XML. Als je die exporteert, kun je de taak onder versiebeheer zetten, naar andere servers uitrollen en terugzetten na een fout. Je hoeft de taak niet steeds met losse cmdlets na te bouwen.

## Wanneer gebruik je dit?

- Je hebt op een testserver een taak ingericht en wilt dezelfde taak op tien servers.
- Je wilt een back-up van alle taken in een map `\Beheer` voor een migratie.
- Je wilt een taakwijziging reviewen in Git (XML laat zich vergelijken).

## Commando's

Een taak exporteren (alleen lezen, schrijft een bestand):

```powershell change
New-Item -ItemType Directory -Path C:\Taken -Force | Out-Null
Export-ScheduledTask -TaskName 'LogOpschonen' -TaskPath '\Beheer\' |
  Out-File -FilePath C:\Taken\LogOpschonen.xml -Encoding Unicode
```

Alle taken in een map exporteren:

```powershell change
Get-ScheduledTask -TaskPath '\Beheer\*' | ForEach-Object {
  Export-ScheduledTask -TaskName $_.TaskName -TaskPath $_.TaskPath |
    Out-File -FilePath ("C:\Taken\{0}.xml" -f $_.TaskName) -Encoding Unicode
}
```

Importeren op een andere computer. De taak draait hier onder SYSTEM, dus er is geen wachtwoord nodig.

```powershell change admin
$xml = Get-Content -Path C:\Taken\LogOpschonen.xml -Raw
Register-ScheduledTask -TaskName 'LogOpschonen' -TaskPath '\Beheer' -Xml $xml
```

Dezelfde import op meerdere servers (vereist remoting en beheerrechten):

```powershell change admin
$servers = 'SRV-APP01','SRV-APP02'
$xml = Get-Content -Path C:\Taken\LogOpschonen.xml -Raw
Invoke-Command -ComputerName $servers -ScriptBlock {
  param($definitie)
  Register-ScheduledTask -TaskName 'LogOpschonen' -TaskPath '\Beheer' -Xml $definitie
} -ArgumentList $xml
```

Controle:

```powershell safe
Get-ScheduledTask -TaskPath '\Beheer\' | Select-Object TaskName, State
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-TaskName` | naam van de taak |
| `-TaskPath` | map in de Taakplanner, met een slash ervoor en erachter bij Export (`\Beheer\`) |
| `-Xml` | de XML-definitie als tekst bij Register-ScheduledTask |
| `-User` en `-Password` | alleen nodig als de taak onder een gewoon account moet draaien |
| `-Encoding Unicode` | de XML van de Taakplanner is UTF-16; sla hem zo op |

## Voorbeeld

Na de import op `SRV-APP02`:

```text output
TaskName       State
--------       -----
LogOpschonen   Ready
```

## Veelvoorkomende fouten

- Een taak onder een gebruikersaccount met opgeslagen wachtwoord: het wachtwoord zit niet in de XML en moet bij importeren opnieuw worden opgegeven.
- Het bestand is als UTF-8 opgeslagen en de import mislukt met een XML-fout; sla op als Unicode (UTF-16).
- De taak verwijst naar een script of pad dat op de doelcomputer niet bestaat. Rol het script eerst uit.
- De taak bestaat al: `Register-ScheduledTask` meldt dit. Gebruik bewust `Unregister-ScheduledTask` of `Set-ScheduledTask`.

## Controle achteraf

Voer de taak eenmaal handmatig uit met `Start-ScheduledTask` en controleer `Get-ScheduledTaskInfo` op `LastTaskResult`. Resultaat 0 betekent dat de actie zonder fout is afgesloten.

> [!TIP] Leg de XML-bestanden in Git, naast het script waar ze naar verwijzen. Een wijziging van de taak wordt dan een reviewbare diff.

---
id: powershell-ntfs-mappenstructuur-rechten-set-acl
title: NTFS-rechten op een mappenstructuur toepassen met Set-Acl
category: automatisering
subcategory: Bestanden en rechten
description: Een afdelingsmap met submappen inrichten met overerving uitgeschakeld en rechten per beveiligingsgroep, via Get-Acl, FileSystemAccessRule en Set-Acl, met controle van het resultaat.
kind: script
platform: Windows Server, Windows 10/11, PowerShell 5.1 en 7
difficulty: gevorderd
tech: [PowerShell, NTFS, Active Directory]
tags: [Set-Acl, Get-Acl, FileSystemAccessRule, SetAccessRule, SetAccessRuleProtection, overerving, inheritance, AGDLP, afdelingsmap, mappenstructuur, NTFS rechten script, Modify, ReadAndExecute, ContainerInherit, ObjectInherit]
wp: [B1-K2-W1, P2-K1-W2]
related: [ntfs-rechten-icacls, powershell-ntfs-rechten-rapport-get-acl, windows-server-share-ntfs-effectieve-rechten, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
status: unverified
source: Microsoft Learn - Set-Acl | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/set-acl | unverified | niet live gecontroleerd
---
## Doel

Rechten op een mappenstructuur reproduceerbaar instellen: een basismap per afdeling, met een groep voor wijzigen en een groep voor lezen, en zonder dat rechten van de bovenliggende map vanzelf binnenkomen. Met PowerShell leg je dat vast in een script, zodat elke afdelingsmap hetzelfde is ingericht.

## Wanneer gebruik je dit?

- Je richt een nieuwe afdelingsshare in en wilt dat alle mappen dezelfde rechtenstructuur krijgen.
- Je wilt ongewenste overerving blokkeren en rechten expliciet toekennen.
- Je wilt het resultaat controleren met een rapport (zie het artikel over `Get-Acl`).

## Commando's

Voor beginners is `icacls` korter. Met `Set-Acl` bouw je een ACL als object op; dat is duidelijker in een script met meerdere regels. Test altijd eerst op een testmap.

Een nieuwe map aanmaken en de rechten instellen. Groepsnamen in het voorbeeld (`CONTOSO\GG-Sales-RW` en `CONTOSO\GG-Sales-RO`) zijn aannames; gebruik jouw eigen groepen.

```powershell change admin
$pad = 'D:\Shares\Sales'
New-Item -ItemType Directory -Path $pad -Force | Out-Null

$acl = Get-Acl -Path $pad
# Overerving blokkeren en bestaande overgeerfde regels niet meenemen (tweede argument $false)
$acl.SetAccessRuleProtection($true, $false)

$erving = [System.Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
$geen   = [System.Security.AccessControl.PropagationFlags]::None
$allow  = [System.Security.AccessControl.AccessControlType]::Allow

$regels = @(
  @('NT AUTHORITY\SYSTEM',   'FullControl'),
  @('BUILTIN\Administrators','FullControl'),
  @('CONTOSO\GG-Sales-RW',   'Modify'),
  @('CONTOSO\GG-Sales-RO',   'ReadAndExecute')
)
foreach ($r in $regels) {
  $rule = New-Object System.Security.AccessControl.FileSystemAccessRule($r[0], $r[1], $erving, $geen, $allow)
  $acl.AddAccessRule($rule)
}
Set-Acl -Path $pad -AclObject $acl
```

Controle (alleen lezen):

```powershell safe
(Get-Acl -Path 'D:\Shares\Sales').Access |
  Select-Object IdentityReference, FileSystemRights, AccessControlType, IsInherited |
  Format-Table -AutoSize
```

Ook een submappenstructuur aanmaken, die de rechten van de afdelingsmap erft:

```powershell change admin
'Inkoop','Verkoop','Archief' | ForEach-Object {
  New-Item -ItemType Directory -Path (Join-Path 'D:\Shares\Sales' $_) -Force | Out-Null
}
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `SetAccessRuleProtection($true, $false)` | schakelt overerving uit en verwijdert de overgeerfde regels |
| `FileSystemAccessRule(identiteit, rechten, overerving, propagatie, type)` | een toegangsregel |
| `Modify` | lezen, schrijven en verwijderen, geen rechten wijzigen |
| `ReadAndExecute` | lezen en uitvoeren |
| `ContainerInherit, ObjectInherit` | regel geldt voor submappen en bestanden |
| `Set-Acl` | schrijft het ACL-object terug naar de map |

## Voorbeeld

Verwachte uitvoer van de controle voor de basismap (voorbeeld):

```text output
IdentityReference      FileSystemRights AccessControlType IsInherited
-----------------      ---------------- ----------------- -----------
NT AUTHORITY\SYSTEM         FullControl             Allow       False
BUILTIN\Administrators      FullControl             Allow       False
CONTOSO\GG-Sales-RW              Modify             Allow       False
CONTOSO\GG-Sales-RO      ReadAndExecute             Allow       False
```

## Veelvoorkomende fouten

- Overerving uitzetten zonder `SYSTEM` en `Administrators` toe te voegen: beheer en back-upsoftware verliezen toegang.
- Een groepsnaam die niet bestaat geeft een fout bij het aanmaken van de regel ("Some or all identity references could not be translated").
- Rechten rechtstreeks aan gebruikers geven in plaats van aan groepen: onbeheersbaar op lange termijn.
- `Set-Acl` op een map met veel bestanden herschrijft alleen de map zelf; overerving doet de rest. Controleer submappen met expliciete rechten.
- Een Deny-regel toevoegen als snelle oplossing: Deny wint van Allow en geeft moeilijk te vinden problemen.

## Controle achteraf

Log in als testgebruiker die lid is van alleen `GG-Sales-RO` en probeer te schrijven (moet mislukken). Voer `icacls D:\Shares\Sales` uit en vergelijk met je script.

> [!WAARSCHUWING] Pas dit eerst toe op een nieuwe of testmap. Het resetten van rechten op een bestaande productiemap kan toegang voor gebruikers ineens afsluiten. Maak vooraf een back-up van de ACL met `icacls D:\Shares\Sales /save C:\Temp\sales-acl.txt /t`.

---
id: powershell-gpo-inventaris-ongekoppeld-uitgeschakeld
title: GPO-inventarisatiescript - ongekoppelde en uitgeschakelde GPO's vinden
category: automatisering
subcategory: Windows-beheer
description: Met Get-GPO en Get-GPOReport in XML-vorm alle GPO's doorlopen en rapporteren welke nergens gekoppeld zijn, welke volledig zijn uitgeschakeld en wanneer ze voor het laatst zijn gewijzigd.
kind: script
platform: Windows Server 2016/2019/2022 met RSAT GroupPolicy-module
difficulty: gevorderd
tech: [PowerShell, GroupPolicy, Active Directory]
tags: [Get-GPO, Get-GPOReport, GPO opruimen, ongekoppelde GPO, unlinked GPO, GpoStatus, AllSettingsDisabled, LinksTo, GPO rapportage, gpo audit, group policy inventory, XML rapport, Backup-GPO]
wp: [P2-K1-W2, P2-K2-W1]
related: [gpo-beheer-powershell, gpo-ontwerp-ou-structuur-richtlijnen, powershell-pscustomobject-rapporten-bouwen, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
status: unverified
source: Microsoft Learn - GroupPolicy module | https://learn.microsoft.com/en-us/powershell/module/grouppolicy/ | unverified | niet live gecontroleerd
---
## Doel

In een domein groeit het aantal GPO's vaak sneller dan het aantal dat nog wordt gebruikt. Dit script maakt een overzicht van alle GPO's met hun status, aantal koppelingen en wijzigingsdatum, zodat je met een onderbouwde lijst kunt opruimen. Het script wijzigt niets.

## Wanneer gebruik je dit?

- Voor een overname, audit of opschoonronde van een bestaand domein.
- Als je wilt weten of een GPO nog ergens aan een OU, site of het domein hangt.
- Als voorbereiding op het uitschakelen of verwijderen van oude beleidsregels (eerst `Backup-GPO`, zie het artikel over GPO-beheer).

## Commando's

Eerst de GPO's en hun status, daarna per GPO het XML-rapport om de koppelingen te lezen.

```powershell safe
Import-Module GroupPolicy

$rapport = foreach ($gpo in Get-GPO -All) {
    [xml]$xml = Get-GPOReport -Guid $gpo.Id -ReportType Xml
    $links = @($xml.GPO.LinksTo)
    [pscustomobject]@{
        Naam       = $gpo.DisplayName
        Status     = $gpo.GpoStatus
        Gekoppeld  = ($links | Where-Object { $_ }).Count
        Gewijzigd  = $gpo.ModificationTime
        Aangemaakt = $gpo.CreationTime
    }
}

$rapport | Sort-Object Gekoppeld, Gewijzigd | Format-Table -AutoSize
$rapport | Where-Object { $_.Gekoppeld -eq 0 } |
    Export-Csv -Path C:\Temp\gpo-ongekoppeld.csv -NoTypeInformation -Delimiter ';' -Encoding UTF8
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Get-GPO -All` | alle GPO's in het domein van de ingelogde gebruiker |
| `GpoStatus` | `AllSettingsEnabled`, `UserSettingsDisabled`, `ComputerSettingsDisabled` of `AllSettingsDisabled` |
| `Get-GPOReport -Guid ... -ReportType Xml` | rapport als XML-tekst; met `[xml]` omzetten naar een object |
| `$xml.GPO.LinksTo` | koppelingen van de GPO (SOMName, SOMPath, Enabled) |
| `Export-Csv -Delimiter ';'` | Nederlandse Excel verwacht een puntkomma |

> [!VERIFIEER] De exacte XML-elementnamen (`GPO.LinksTo`, `SOMPath`) zijn niet live gecontroleerd. Bekijk eerst een los rapport met `Get-GPOReport -Name '<naam>' -ReportType Xml` en pas het script aan als de structuur bij jouw Windows-versie anders is.

## Voorbeeld

Verwachte uitvoer (voorbeeld, domein contoso.local):

```text output
Naam                       Status                 Gekoppeld Gewijzigd
----                       ------                 --------- ---------
Test - Bureaublad oud      AllSettingsDisabled            0 12-03-2023 09:14:02
Printers Verkoop 2019      AllSettingsEnabled             0 04-11-2022 15:40:11
Default Domain Policy      AllSettingsEnabled             1 02-09-2026 08:01:55
```

Een GPO met 0 koppelingen en status `AllSettingsDisabled` is de eerste kandidaat. Een GPO zonder koppeling kan nog wel bedoeld zijn voor handmatige koppeling door een ander beheerteam: vraag dat na.

## Veelvoorkomende fouten

- `Get-GPOReport` zonder RSAT-module: "The term 'Get-GPOReport' is not recognized". Installeer de RSAT-functie Group Policy Management Tools.
- Concluderen dat een GPO ongebruikt is omdat hij niet in dit domein gekoppeld is; kijk ook naar sites en andere domeinen.
- Een lange `foreach` met honderden GPO's: elk rapport is een aparte aanroep naar een domeincontroller; draai het buiten kantooruren.
- Een uitgeschakelde koppeling telt in dit script nog als koppeling; kijk in `LinksTo` naar het veld `Enabled`.

## Controle achteraf

Open in de GPMC een kandidaat en kijk op het tabblad Bereik (Scope) of er geen koppeling staat. Maak voor verwijderen altijd een back-up: `Backup-GPO -Name '<naam>' -Path D:\GPO-Backup`.

> [!WAARSCHUWING] Verwijder nooit direct op basis van dit rapport. Zet eerst de GPO op `AllSettingsDisabled` of verplaats hem naar een quarantainefase, wacht een bewaartermijn af en maak een back-up.
---
id: powershell-dsc-concept-configuration-mof
title: PowerShell DSC - desired state configuration als concept en eerste voorbeeld
category: automatisering
subcategory: Configuratiebeheer
description: Uitleg van Desired State Configuration in Windows PowerShell 5.1 (Configuration, MOF, LCM, push) met een klein voorbeeld dat een map, een registerwaarde en een service afdwingt.
kind: concept
platform: Windows PowerShell 5.1, Windows Server
difficulty: gevorderd
tech: [PowerShell, DSC, Windows Server]
tags: [DSC, Desired State Configuration, Configuration, MOF, LCM, Local Configuration Manager, Start-DscConfiguration, Test-DscConfiguration, Get-DscConfiguration, push, pull, idempotent, configuratiebeheer, drift, configuration drift]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-config-json-psd1-scripts, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, ansible-windows-winrm-beheren]
status: unverified
source: Microsoft Learn - PowerShell Desired State Configuration | https://learn.microsoft.com/en-us/powershell/dsc/overview | unverified | niet live gecontroleerd
---
## Doel

Met DSC beschrijf je **hoe een server eruit moet zien** (map aanwezig, service draait, registerwaarde gezet) in plaats van de stappen om daar te komen. Windows past de configuratie toe en kan afwijkingen (drift) detecteren. De aanpak is idempotent: tweemaal toepassen levert hetzelfde resultaat.

## Wanneer gebruik je dit?

- Meerdere servers moeten dezelfde basisinrichting hebben en je wilt afwijkingen kunnen aantonen.
- Je wilt in een toets of lab uitleggen wat declaratief beheer is, in tegenstelling tot een imperatief script.
- Voor nieuwe projecten kijk je ook naar alternatieven zoals Ansible of Intune; DSC in Windows PowerShell 5.1 wordt nog veel gebruikt, maar de nieuwere DSC-versie werkt anders.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Configuration | scriptblok met het sleutelwoord `Configuration` dat het gewenste eindresultaat beschrijft |
| Resource | bouwsteen zoals `File`, `Registry`, `Service`, `WindowsFeature` |
| MOF | het gegenereerde bestand per node dat de LCM uitvoert |
| LCM | Local Configuration Manager: de agent op de node die de MOF toepast |
| Push / Pull | je stuurt de MOF zelf naar de node, of de node haalt hem op bij een pull-server |

## Commando's

Configuratie definieren, MOF genereren en toepassen op de lokale machine. Voer dit eerst in een testomgeving uit.

```powershell change admin
Configuration BasisServer {
    Import-DscResource -ModuleName PSDesiredStateConfiguration
    Node 'localhost' {
        File Beheermap {
            DestinationPath = 'C:\Beheer'
            Type            = 'Directory'
            Ensure          = 'Present'
        }
        Registry Voorbeeldwaarde {
            Key       = 'HKEY_LOCAL_MACHINE\SOFTWARE\Contoso'
            ValueName = 'Omgeving'
            ValueData = 'Test'
            ValueType = 'String'
            Ensure    = 'Present'
        }
        Service Spooler {
            Name        = 'Spooler'
            StartupType = 'Automatic'
            State       = 'Running'
        }
    }
}

BasisServer -OutputPath C:\DSC\BasisServer
Start-DscConfiguration -Path C:\DSC\BasisServer -Wait -Verbose
```

Controleren of de machine nog aan de configuratie voldoet en wat de laatste status was:

```powershell safe
Test-DscConfiguration
Get-DscConfigurationStatus
Get-DscConfiguration
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `BasisServer -OutputPath` | genereert `localhost.mof` in die map; er wordt nog niets toegepast |
| `Start-DscConfiguration -Path` | past de MOF's in die map toe |
| `-Wait -Verbose` | wacht op het resultaat en toont de stappen |
| `-Force` | nodig als de LCM al met een andere bewerking bezig is |
| `Test-DscConfiguration` | geeft `True` of `False`: komt de machine overeen met de laatst toegepaste configuratie |

## Voorbeeld

Verwachte uitvoer van de test na een succesvolle toepassing (voorbeeld):

```text output
True
```

Wijzig daarna handmatig de registerwaarde en voer `Test-DscConfiguration` opnieuw uit: het resultaat is `False`. Een nieuwe `Start-DscConfiguration` zet de waarde terug.

## Veelvoorkomende fouten

- Een `Configuration` zonder aanroep: het scriptblok definieert alleen; je moet de naam aanroepen om de MOF te genereren.
- DSC in een PowerShell 7-sessie proberen: `Start-DscConfiguration` hoort bij Windows PowerShell 5.1; gebruik `powershell.exe`.
- Wachtwoorden in een MOF opslaan zonder certificaat: versleutel met een certificaat; platte tekst in een MOF is een risico.
- De LCM staat op een pull-server ingesteld en overschrijft handmatig toegepaste configuratie.

## Controle achteraf

`Get-DscConfigurationStatus` toont of de laatste uitvoering is geslaagd. Controleer de resultaten ook buiten DSC: `Get-Item C:\Beheer` en `Get-Service Spooler`.

> [!LET OP] Een DSC-configuratie dwingt af. Een verkeerde `Ensure = 'Absent'` of een verkeerd pad kan bestanden of services verwijderen. Test op een labserver.

> [!VERIFIEER] Controleer in de actuele Microsoft-documentatie welke DSC-versie bij jouw PowerShell-versie hoort en of de genoemde resources in jouw omgeving aanwezig zijn.
---
id: powershell-home-folder-provisioning-script
title: Home-folders aanmaken met rechten en AD-koppeling in een script
category: automatisering
subcategory: Bestanden en NTFS
description: Per gebruiker een home-folder op een bestandsserver aanmaken, overerving en rechten instellen en HomeDirectory en HomeDrive in Active Directory zetten, met controle op bestaande mappen.
kind: script
platform: Windows Server 2016+ als bestandsserver, RSAT ActiveDirectory-module
difficulty: gevorderd
tech: [PowerShell, NTFS, Active Directory, SMB]
tags: [home folder, homedirectory, homedrive, Set-ADUser, Set-Acl, FileSystemAccessRule, New-Item, gebruikersmap, persoonlijke map, provisioning, onboarding, share, rechten, NTFS, user folder]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-ntfs-mappenstructuur-rechten-set-acl, ntfs-rechten-icacls, powershell-ntfs-rechten-rapport-get-acl, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
status: unverified
source: Microsoft Learn - Set-ADUser | https://learn.microsoft.com/en-us/powershell/module/activedirectory/set-aduser | unverified | niet live gecontroleerd
---
## Doel

Voor elke nieuwe medewerker een persoonlijke map op de bestandsserver maken, zodat alleen die gebruiker (en beheer) erbij kan, en het pad in het AD-account zetten zodat Windows de map als schijfletter koppelt.

## Wanneer gebruik je dit?

- Bij onboarding van meerdere gebruikers uit een CSV of een OU.
- Wanneer bestaande accounts een `HomeDirectory` missen.
- Je gaat uit van een verborgen share `\\FS01\Home$` die al bestaat met ruime rechten op shareniveau; de NTFS-rechten regelen de echte toegang.

## Opzet

1. Share `\\FS01\Home$` en basismap `D:\Home` bestaan.
2. Het script maakt `D:\Home\<sam>`, zet een ACL met de gebruiker en de beheerders en vult de AD-velden.

## Commando's

Eerst alleen lezen om te zien wie nog geen home-folder heeft:

```powershell safe
Get-ADUser -SearchBase 'OU=Medewerkers,DC=contoso,DC=local' -Filter * -Properties HomeDirectory |
    Where-Object { -not $_.HomeDirectory } |
    Select-Object SamAccountName, Name
```

Aanmaken en rechten zetten voor een gebruiker (test eerst met een testaccount):

```powershell change admin
$sam   = 'jjansen'
$basis = 'D:\Home'
$pad   = Join-Path $basis $sam

if (-not (Test-Path $pad)) {
    New-Item -Path $pad -ItemType Directory | Out-Null
}

$acl = Get-Acl $pad
$acl.SetAccessRuleProtection($true, $false)
$regels = @(
    @('NT AUTHORITY\SYSTEM',    'FullControl'),
    @('BUILTIN\Administrators', 'FullControl'),
    @("CONTOSO\$sam",           'Modify')
)
foreach ($r in $regels) {
    $acl.AddAccessRule((New-Object System.Security.AccessControl.FileSystemAccessRule(
        $r[0], $r[1], 'ContainerInherit,ObjectInherit', 'None', 'Allow')))
}
Set-Acl -Path $pad -AclObject $acl

Set-ADUser -Identity $sam -HomeDrive 'H:' -HomeDirectory "\\FS01\Home`$\$sam"
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Join-Path` | bouwt het pad zonder slash-fouten |
| `SetAccessRuleProtection($true, $false)` | zet overerving uit en neemt geen overgeerfde regels mee |
| `-HomeDrive 'H:'` | schijfletter bij inloggen |
| `-HomeDirectory` | UNC-pad, niet het lokale pad `D:\Home\...` |

## Voorbeeld

Controle voor een gebruiker (voorbeeld):

```text output
SamAccountName HomeDrive HomeDirectory
-------------- --------- -------------
jjansen        H:        \\FS01\Home$\jjansen
```

## Veelvoorkomende fouten

- `HomeDirectory` met het lokale pad `D:\Home\jjansen` invullen: clients kunnen dat niet verbinden.
- Het dollarteken in `Home$` in dubbele aanhalingstekens niet escapen: PowerShell leest `$\` of `$sam` als variabele. Gebruik een backtick vóór het dollarteken, zoals in het voorbeeld.
- Het account bestaat nog niet op het moment van `Set-Acl`: "Some or all identity references could not be translated". Wacht op AD-replicatie of werk tegen dezelfde DC.
- Rechten verlenen aan `Everyone` om problemen te omzeilen.

## Controle achteraf

Log in als de gebruiker op een testclient: schijf `H:` verschijnt en de gebruiker kan een bestand maken. Een andere gebruiker krijgt "Toegang geweigerd". Gebruik `icacls D:\Home\jjansen` om de ACL te lezen.

> [!LET OP] Verwijder nooit automatisch een home-folder bij offboarding; bewaar hem volgens het bewaarbeleid van de organisatie.
---
id: powershell-offboarding-leaver-script-rollback
title: Offboarding-script met groepsexport zodat het terug te draaien is
category: automatisering
subcategory: Active Directory
description: Een leaver uitschakelen, zijn groepslidmaatschappen eerst naar een bestand wegschrijven, het account naar een quarantaine-OU verplaatsen en zo nodig volledig herstellen.
kind: script
platform: Windows Server, RSAT ActiveDirectory-module
difficulty: gevorderd
tech: [PowerShell, Active Directory]
tags: [offboarding, leaver, Disable-ADAccount, Move-ADObject, Remove-ADGroupMember, MemberOf, rollback, terugdraaien, quarantaine OU, uitdienst, account uitschakelen, groepen exporteren, joiner mover leaver]
wp: [P2-K1-W2, P2-K2-W2]
related: [powershell-active-directory-bulk-onderhoud, ad-groepslidmaatschappen-exporteren-powershell, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, powershell-retry-met-backoff]
status: unverified
source: Microsoft Learn - ActiveDirectory module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | unverified | niet live gecontroleerd
---
## Doel

Bij uitdiensttreding wil je een account snel veilig maken zonder informatie te verliezen. Het script legt eerst vast waar de gebruiker lid van was, schakelt het account uit, haalt de groepen weg en verplaatst het account. Door de export kun je alles herstellen als HR de beslissing terugdraait.

## Wanneer gebruik je dit?

- Vaste procedure bij uitdienst, met een bewaartermijn voordat het account wordt verwijderd.
- Tijdelijk uitgeschakelde accounts (bijvoorbeeld langdurig verlof) die je hetzelfde wilt behandelen.

## Commando's

Stap 1: alleen lezen en vastleggen.

```powershell safe
$sam = 'pdevries'
$u   = Get-ADUser -Identity $sam -Properties MemberOf, Description, Enabled
$u.MemberOf | Set-Content -Path "C:\Beheer\Leavers\$sam-groepen.txt" -Encoding UTF8
$u | Select-Object SamAccountName, Enabled, DistinguishedName
```

Stap 2: wijzigen. Test op een testaccount.

```powershell change admin
$sam = 'pdevries'
$u   = Get-ADUser -Identity $sam -Properties MemberOf
Disable-ADAccount -Identity $sam
Set-ADUser -Identity $sam -Description "Uitdienst $(Get-Date -Format yyyy-MM-dd)"
foreach ($g in $u.MemberOf) {
    Remove-ADGroupMember -Identity $g -Members $sam -Confirm:$false
}
Move-ADObject -Identity $u.DistinguishedName -TargetPath 'OU=Leavers,DC=contoso,DC=local'
```

Stap 3: herstellen als dat nodig is.

```powershell change admin
$sam = 'pdevries'
$dn  = (Get-ADUser -Identity $sam).DistinguishedName
Move-ADObject -Identity $dn -TargetPath 'OU=Medewerkers,DC=contoso,DC=local'
Get-Content "C:\Beheer\Leavers\$sam-groepen.txt" | ForEach-Object {
    Add-ADGroupMember -Identity $_ -Members $sam
}
Enable-ADAccount -Identity $sam
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `MemberOf` | lijst met DN's van groepen waar de gebruiker direct lid van is |
| `-Confirm:$false` | geen bevestiging per groep (alleen na een test) |
| `-TargetPath` | DN van de doel-OU |

## Voorbeeld

Inhoud van het exportbestand (voorbeeld):

```text output
CN=GG-Sales-RW,OU=Groepen,DC=contoso,DC=local
CN=GG-VPN,OU=Groepen,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- `MemberOf` bevat de primaire groep (meestal Domain Users) niet; die hoeft ook niet verwijderd te worden.
- Een beveiligde groep geeft "Insufficient access rights". Log de fout en ga door met de volgende groep.
- Het account verplaatsen voordat de groepen zijn opgeslagen: bij een fout in het script ben je de informatie kwijt.
- Een OU waar je geen verplaatsrechten op hebt: controleer delegatie.

## Controle achteraf

```powershell safe
Get-ADUser -Identity pdevries -Properties Enabled, MemberOf, Description |
    Select-Object Enabled, Description, @{n='Groepen';e={$_.MemberOf.Count}}
```

> [!WAARSCHUWING] Mailbox, licenties, home-folder en gedeelde toegang vallen buiten dit script. Regel die apart en volgens het bewaarbeleid.
---
id: powershell-netwerkconfiguratie-statisch-ip-script
title: Netwerkconfiguratie instellen en terugdraaien met NetAdapter- en NetTCPIP-cmdlets
category: automatisering
subcategory: Netwerk met PowerShell
description: Een statisch IP-adres, gateway en DNS-servers instellen met New-NetIPAddress en Set-DnsClientServerAddress, de huidige instelling eerst opslaan en terug naar DHCP kunnen.
kind: script
platform: Windows 10/11, Windows Server 2016+
difficulty: gemiddeld
tech: [PowerShell, NetTCPIP, Windows]
tags: [Get-NetAdapter, New-NetIPAddress, Remove-NetIPAddress, Set-DnsClientServerAddress, Set-NetIPInterface, Get-NetIPConfiguration, Rename-NetAdapter, statisch IP, DHCP, gateway, DNS, netwerkconfiguratie, InterfaceAlias, PrefixLength, Remove-NetRoute]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-remoting-invoke-command, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, powershell-foutafhandeling-try-catch]
status: unverified
source: Microsoft Learn - NetTCPIP module | https://learn.microsoft.com/en-us/powershell/module/nettcpip/ | unverified | niet live gecontroleerd
---
## Doel

IP-instellingen met cmdlets zijn reproduceerbaar en passen in een script. De cmdlets werken op een interface via `InterfaceAlias`. Dit artikel laat een veilige volgorde zien: huidige situatie vastleggen, wijzigen, controleren en terug naar DHCP.

## Wanneer gebruik je dit?

- Nieuwe server of VM inrichten met een vast adres.
- DNS-servers aanpassen op veel machines.
- Een lab dat steeds van statisch naar DHCP moet wisselen.

## Commando's

Eerst vastleggen (alleen lezen):

```powershell safe
Get-NetAdapter | Where-Object Status -eq 'Up' | Select-Object Name, InterfaceDescription, MacAddress, LinkSpeed
Get-NetIPConfiguration -InterfaceAlias 'Ethernet'
Get-NetIPConfiguration -InterfaceAlias 'Ethernet' | Out-File C:\Beheer\net-voor.txt
```

Statisch instellen. Staat er al een DHCP-adres of standaardroute, dan geeft `New-NetIPAddress` een fout; verwijder die eerst.

```powershell change admin
$alias = 'Ethernet'
Set-NetIPInterface -InterfaceAlias $alias -Dhcp Disabled
Get-NetIPAddress -InterfaceAlias $alias -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Remove-NetIPAddress -Confirm:$false
Remove-NetRoute -InterfaceAlias $alias -DestinationPrefix '0.0.0.0/0' -Confirm:$false -ErrorAction SilentlyContinue

New-NetIPAddress -InterfaceAlias $alias -IPAddress 192.168.10.25 -PrefixLength 24 -DefaultGateway 192.168.10.1
Set-DnsClientServerAddress -InterfaceAlias $alias -ServerAddresses 192.168.10.10, 192.168.10.11
```

Terug naar DHCP:

```powershell change admin
$alias = 'Ethernet'
Set-NetIPInterface -InterfaceAlias $alias -Dhcp Enabled
Set-DnsClientServerAddress -InterfaceAlias $alias -ResetServerAddresses
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-InterfaceAlias` | naam van de adapter zoals getoond door `Get-NetAdapter` |
| `-PrefixLength 24` | subnetmasker 255.255.255.0 |
| `-DefaultGateway` | zet ook de standaardroute |
| `-ResetServerAddresses` | verwijdert handmatige DNS-servers |

## Voorbeeld

Verwachte uitvoer van de controle (voorbeeld):

```text output
InterfaceAlias       : Ethernet
IPv4Address          : 192.168.10.25
IPv4DefaultGateway   : 192.168.10.1
DNSServer            : 192.168.10.10, 192.168.10.11
```

## Veelvoorkomende fouten

- Een script via een netwerkverbinding op dezelfde adapter uitvoeren (RDP, remoting): de sessie valt weg zodra het adres verandert. Gebruik de console of plan de wijziging in een geplande taak.
- Een bestaande standaardroute: foutmelding dat de route al bestaat. Verwijder eerst de oude route.
- Een verkeerd `-InterfaceAlias`: controleer met `Get-NetAdapter`; namen met spaties tussen aanhalingstekens.
- Prefixlengte verwarren met een masker: gebruik 24, niet 255.255.255.0.

## Controle achteraf

```powershell safe
Test-NetConnection 192.168.10.1
Resolve-DnsName contoso.local
```

> [!GEVAAR] Een foute wijziging op een externe server sluit je buiten. Zorg voor console- of out-of-band-toegang voordat je het adres van de beheeradapter wijzigt.
---
id: powershell-pswindowsupdate-module-third-party
title: Windows-updates beheren met de PSWindowsUpdate-module (third-party)
category: automatisering
subcategory: Updates en patching
description: Wat de community-module PSWindowsUpdate doet, hoe je hem installeert uit de PowerShell Gallery, updates controleert en installeert, en waarom je hem als third-party software eerst moet beoordelen.
kind: procedure
platform: Windows 10/11, Windows Server, Windows PowerShell 5.1
difficulty: gemiddeld
tech: [PowerShell, PSGallery, Windows Update]
tags: [PSWindowsUpdate, Get-WindowsUpdate, Install-WindowsUpdate, Get-WUHistory, Get-WURebootStatus, Hide-WindowsUpdate, third-party, PowerShell Gallery, Install-Module, updates installeren, patchen, patch management, windows update script, reboot]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-modules-psgallery-profiel, windows-update-fouten-diagnosepad, windows-update-hotfix-wusa, wsus-groepen-goedkeuringen-gpo]
status: unverified
source: PowerShell Gallery - PSWindowsUpdate (third-party, niet van Microsoft) | https://www.powershellgallery.com/packages/PSWindowsUpdate | unverified | niet live gecontroleerd
---
## Doel

Windows Update heeft in Windows PowerShell geen eenvoudige ingebouwde cmdlets om updates te zoeken en te installeren. De module **PSWindowsUpdate** vult dat gat. Het is **geen Microsoft-product**: het is een community-module in de PowerShell Gallery. Behandel hem dus als third-party software.

## Wanneer gebruik je dit?

- Een losse server of lab-VM zonder WSUS of Intune waarop je updates vanuit een script wilt installeren.
- Je wilt een lijst met beschikbare updates ophalen voor een rapport.
- Niet geschikt als vervanging van een goed patchproces met testgroepen en onderhoudsvensters.

## Commando's

Module controleren en installeren (installeren is een wijziging en vraagt om vertrouwen in de PSGallery):

```powershell safe
Get-Module -ListAvailable PSWindowsUpdate
Find-Module PSWindowsUpdate | Select-Object Name, Version, Author
```

```powershell change admin
Install-Module -Name PSWindowsUpdate -Scope AllUsers
Import-Module PSWindowsUpdate
```

Beschikbare updates bekijken, geschiedenis lezen en de herstartstatus ophalen:

```powershell safe
Get-WindowsUpdate
Get-WUHistory | Select-Object -First 10 Date, Title, Result
Get-WURebootStatus
```

Updates installeren zonder automatische herstart:

```powershell change admin
Install-WindowsUpdate -AcceptAll -IgnoreReboot
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Get-WindowsUpdate` | zoekt beschikbare updates, installeert niets |
| `Install-WindowsUpdate` | download en installeert |
| `-AcceptAll` | beantwoordt de bevestigingsvragen met ja |
| `-IgnoreReboot` | herstart niet; je plant de herstart zelf |
| `-AutoReboot` | herstart direct als dat nodig is (gebruik met voorzichtigheid) |
| `Get-WURebootStatus` | meldt of een herstart nodig is |

> [!VERIFIEER] Parameternamen en gedrag van derde partijen veranderen per versie. Controleer met `Get-Help Install-WindowsUpdate -Full` welke parameters jouw versie kent voordat je het in een script of taak zet.

## Voorbeeld

Voorbeeld van een lijst (waarden verzonnen om de vorm te tonen):

```text output
ComputerName Status KB          Size Title
------------ ------ --         ---- -----
SRV-FS01     ------ KB5000000  45 MB 2026-11 Cumulative Update for Windows Server
```

## Veelvoorkomende fouten

- Installeren uit een niet-vertrouwde repository zonder de module te beoordelen: bekijk auteur, versie en broncode eerst; in een bedrijfsomgeving past een interne repository of goedkeuring.
- Het script tijdens kantooruren met `-AutoReboot` draaien: servers herstarten onverwacht.
- WSUS of Intune stuurt dezelfde machine al aan: beleid en script werken tegen elkaar.
- Geen administratorrechten: de installatie mislukt met een toegangsfout.

## Controle achteraf

```powershell safe
Get-WUHistory | Select-Object -First 5 Date, Title, Result
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5
```

> [!WAARSCHUWING] Test op een testmachine en neem een snapshot of back-up voor je op productie patcht.
---
id: powershell-ise-versus-vscode-scripteditor
title: PowerShell ISE of Visual Studio Code - welke scripteditor gebruik je?
category: automatisering
subcategory: Scriptbeheer
description: Vergelijking van de PowerShell ISE en Visual Studio Code met de PowerShell-extensie voor beheerders, met de belangrijkste verschillen, een installatieroute en een migratiechecklist.
kind: reference
platform: Windows 10/11, Windows Server
difficulty: beginner
tech: [PowerShell, ISE, VS Code]
tags: [PowerShell ISE, VS Code, Visual Studio Code, ms-vscode.PowerShell, scripteditor, debugger, F5, F8, breakpoint, PowerShell 7, extensie, IDE, script schrijven]
wp: [P2-K1-W2]
related: [powershell-basis, powershell-modules-psgallery-profiel, windows-winget-apps-veilig-beheren, powershell-pester-beheerscripts-testen]
status: unverified
source: Microsoft Learn - PowerShell in Visual Studio Code | https://learn.microsoft.com/en-us/powershell/scripting/dev-cross-plat/vscode/using-vscode | unverified | niet live gecontroleerd
---
## Doel

Kiezen waar je PowerShell-scripts in schrijft, test en debugt, en weten waarom Microsoft Visual Studio Code als eerste keuze aanwijst.

## Vergelijking

| Onderwerp | PowerShell ISE | Visual Studio Code + PowerShell-extensie |
| --- | --- | --- |
| Meegeleverd | ja, in Windows (op Server als optionele functie) | nee, apart installeren |
| PowerShell-versie | alleen Windows PowerShell 5.1 | Windows PowerShell 5.1 en PowerShell 7 |
| Ontwikkeling | geen nieuwe functies | actief doorontwikkeld |
| Git, tabbladen, zoeken in mappen | beperkt | ingebouwd |
| Debuggen | breakpoints, stap voor stap | breakpoints, watch, call stack, debugconsole |
| Linting | geen | PSScriptAnalyzer via de extensie |
| Andere talen (JSON, YAML, Markdown) | nauwelijks | goed |

> [!INFO] Microsoft beschouwt de ISE als een tool zonder nieuwe functies. Voor nieuwe scripts en voor PowerShell 7 is VS Code de aanbevolen keuze. Controleer de actuele status in de documentatie.

## Commando's

Installeren op een client met winget en daarna de extensie:

```powershell change
winget install --id Microsoft.VisualStudioCode -e
code --install-extension ms-vscode.PowerShell
```

ISE op Windows Server toevoegen als optionele functie (alleen als je die nodig hebt):

```powershell change admin
Install-WindowsFeature -Name PowerShell-ISE
```

Controleren welke versie je sessie draait:

```powershell safe
$PSVersionTable.PSVersion
$PSVersionTable.PSEdition
```

## Veelgebruikte sneltoetsen

| Toets | ISE | VS Code |
| --- | --- | --- |
| F5 | script uitvoeren | foutopsporing starten of script uitvoeren |
| F8 | selectie uitvoeren | selectie uitvoeren |
| Ctrl+Shift+P | niet beschikbaar | opdrachtenpalet |

## Veelvoorkomende fouten

- Een script met PowerShell 7-syntaxis (zoals `??`, `-Parallel`) in de ISE schrijven: de ISE draait Windows PowerShell 5.1 en geeft fouten.
- Terminalgedrag verwarren: de geïntegreerde terminal van VS Code gebruikt het profiel dat je gekozen hebt; controleer met `$PSVersionTable`.
- Scripts met een BOM-loze UTF-8-codering openen in de ISE: speciale tekens (ë, é) kunnen fout verschijnen. Sla scripts op als UTF-8 met BOM voor Windows PowerShell 5.1 als je tekens buiten ASCII gebruikt.
- Debuggen in een productiesessie; test altijd in een lab of met `-WhatIf`.

## Controle achteraf

Open een testscript, plaats een breakpoint op een regel en start het debuggen. Controleer dat de uitvoering stopt en dat je variabelen kunt inspecteren.

> [!TIP] Zet in VS Code PSScriptAnalyzer aan: het markeert onveilige of verouderde constructies terwijl je typt.
---
id: powershell-executionpolicy-scopes-unblock-file
title: Execution policy begrijpen - scopes, RemoteSigned en Unblock-File
category: automatisering
subcategory: Scriptbeheer
description: Hoe de PowerShell-execution policy per scope werkt, hoe je de effectieve instelling leest, waarom een gedownload script wordt geblokkeerd en hoe je Unblock-File veilig gebruikt.
kind: reference
platform: Windows PowerShell 5.1 en PowerShell 7 op Windows
difficulty: gemiddeld
tech: [PowerShell, Windows, Group Policy]
tags: [execution policy, Get-ExecutionPolicy, Set-ExecutionPolicy, RemoteSigned, AllSigned, Bypass, Unrestricted, Restricted, MachinePolicy, CurrentUser, LocalMachine, Process, Unblock-File, Zone.Identifier, script wordt geblokkeerd, running scripts is disabled]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-authenticode-script-ondertekenen, windows-powershell-constrained-language-amsi-logging, powershell-basis]
status: unverified
source: Microsoft Learn - about_Execution_Policies | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies | unverified | niet live gecontroleerd
---
## Doel

De execution policy bepaalt onder welke voorwaarden PowerShell scripts uitvoert. Het is een veiligheidsnet tegen per ongeluk een onbekend script draaien, **geen beveiligingsgrens**: iemand kan de policy omzeilen. Dit artikel legt de scopes en de gangbare instellingen uit.

## Wanneer gebruik je dit?

- De foutmelding dat het uitvoeren van scripts op dit systeem is uitgeschakeld (running scripts is disabled).
- Een gedownload script werkt niet terwijl een zelfgemaakt script wel werkt.
- Je beheert een beleid via Group Policy en wilt begrijpen waarom een lokale instelling niet telt.

## Scopes (van hoog naar laag)

| Scope | Waar ingesteld |
| --- | --- |
| `MachinePolicy` | Group Policy voor de computer |
| `UserPolicy` | Group Policy voor de gebruiker |
| `Process` | alleen de huidige sessie |
| `CurrentUser` | register van de gebruiker |
| `LocalMachine` | register van de computer (admin nodig) |

Een instelling uit Group Policy wint van een lokale. Zonder instelling is de standaard op Windows-clients `Restricted` en op Windows Server `RemoteSigned`.

| Waarde | Betekenis |
| --- | --- |
| `Restricted` | geen scripts, alleen losse commando's |
| `AllSigned` | alleen scripts met een geldige handtekening van een vertrouwde uitgever |
| `RemoteSigned` | lokale scripts vrij; gedownloade scripts moeten ondertekend zijn |
| `Unrestricted` | alles mag, gedownloade scripts geven een waarschuwing |
| `Bypass` | niets wordt geblokkeerd, geen waarschuwingen |

## Commando's

Effectieve situatie lezen:

```powershell safe
Get-ExecutionPolicy -List
Get-ExecutionPolicy
```

Voor jezelf instellen, zonder admin en zonder de machine te wijzigen:

```powershell change
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Eenmalig voor een enkele sessie of aanroep:

```powershell change
powershell.exe -ExecutionPolicy Bypass -File C:\Scripts\inventaris.ps1
```

Gedownload script controleren en het blokkeringsmerk verwijderen na inspectie:

```powershell safe
Get-Item C:\Downloads\tool.ps1 -Stream Zone.Identifier -ErrorAction SilentlyContinue
```

```powershell change
Unblock-File -Path C:\Downloads\tool.ps1
```

## Voorbeeld

Verwachte uitvoer van `Get-ExecutionPolicy -List` (voorbeeld):

```text output
        Scope ExecutionPolicy
        ----- ---------------
MachinePolicy       Undefined
   UserPolicy       Undefined
      Process       Undefined
  CurrentUser    RemoteSigned
 LocalMachine       Undefined
```

## Veelvoorkomende fouten

- `Bypass` op `LocalMachine` zetten om een probleem te omzeilen: dit haalt het vangnet weg op het hele systeem.
- Een scope proberen te wijzigen die door Group Policy is bepaald: de wijziging lukt niet of heeft geen effect.
- `Unblock-File` toepassen op een script dat je nog niet hebt gelezen.
- Denken dat de policy kwaadaardige code tegenhoudt: een gebruiker kan de inhoud kopiëren en plakken.

## Controle achteraf

Voer `Get-ExecutionPolicy -List` opnieuw uit en start het script. Controleer in een bedrijfsomgeving of de GPO-instelling niet afwijkt.

> [!WAARSCHUWING] Gebruik `Unblock-File` alleen op scripts waarvan je de inhoud en de herkomst hebt beoordeeld. Voor eigen scripts in een team is ondertekenen (zie het artikel over Authenticode) de nettere oplossing.
---
id: powershell-progresspreference-write-progress-lange-taken
title: Voortgang tonen of onderdrukken bij lange taken met Write-Progress en ProgressPreference
category: automatisering
subcategory: Scriptbeheer
description: Een voortgangsbalk toevoegen aan lange scripts met Write-Progress, wanneer je hem beter uitzet met $ProgressPreference en hoe je lange taken zichtbaar maakt in logs en geplande taken.
kind: procedure
platform: Windows PowerShell 5.1 en PowerShell 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [Write-Progress, ProgressPreference, SilentlyContinue, voortgangsbalk, progress bar, lange taak, Invoke-WebRequest traag, PercentComplete, Activity, Status, Id, Completed, geplande taak, logging, ProgressAction]
wp: [P2-K1-W2]
related: [powershell-logging-transcript-functies, powershell-invoke-webrequest-downloaden-controleren, powershell-parallel-throttlelimiet, powershell-jobs-threadjob-runspaces-concept]
status: unverified
source: Microsoft Learn - Write-Progress | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/write-progress | unverified | niet live gecontroleerd
---
## Doel

Een script dat twintig minuten werkt zonder enige melding lijkt vastgelopen. `Write-Progress` toont hoever het is. Tegelijk kan de voortgangsweergave zelf een script vertragen en heeft een geplande taak geen scherm. Dit artikel laat zien wanneer je welke keuze maakt.

## Wanneer gebruik je dit?

- Een interactief script verwerkt honderden machines of bestanden.
- Een download met `Invoke-WebRequest` in Windows PowerShell 5.1 is onverwacht traag.
- Een script draait als geplande taak: gebruik logregels in plaats van een balk.

## Commando's

Voortgang met een telling en percentage. Werk niet bij elke iteratie bij als je honderdduizenden items hebt.

```powershell safe
$bestanden = Get-ChildItem -Path C:\Windows\System32 -File | Select-Object -First 400
$i = 0
foreach ($f in $bestanden) {
    $i++
    if ($i % 20 -eq 0) {
        Write-Progress -Activity 'Bestanden controleren' -Status "$i van $($bestanden.Count)" -PercentComplete ($i / $bestanden.Count * 100)
    }
    $null = Get-FileHash -Path $f.FullName
}
Write-Progress -Activity 'Bestanden controleren' -Completed
```

Voortgangsweergave tijdelijk uitzetten in een script (alleen de huidige scope):

```powershell change
$ProgressPreference = 'SilentlyContinue'
Invoke-WebRequest -Uri 'https://example.com/bestand.zip' -OutFile C:\Temp\bestand.zip
$ProgressPreference = 'Continue'
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-Activity` | titel van de balk |
| `-Status` | korte tekst onder de balk |
| `-PercentComplete` | 0 tot en met 100 |
| `-Id` en `-ParentId` | geneste balken voor een binnen- en buitenlus |
| `-Completed` | verbergt de balk |
| `$ProgressPreference` | `Continue` toont voortgang, `SilentlyContinue` verbergt hem |

> [!INFO] In Windows PowerShell 5.1 is de voortgangsbalk bij `Invoke-WebRequest` een bekende oorzaak van trage downloads; zet hem uit zoals hierboven.

## Voorbeeld

Een lus van 400 items met `$i % 20` geeft 20 updates. Zonder die rem zou het scherm 400 keer worden herschreven. Meet het verschil met `Measure-Command`.

## Veelvoorkomende fouten

- Een balk vergeten af te sluiten met `-Completed`: de balk blijft staan.
- `$ProgressPreference = 'SilentlyContinue'` globaal in een profiel zetten: andere scripts tonen nooit voortgang meer.
- Voortgang gebruiken in een geplande taak of CI-run en dan niets in het logbestand hebben. Schrijf daar ook `Write-Output` of een logregel weg (zie het artikel over transcripts).
- `-PercentComplete` buiten 0-100: foutmelding.

## Controle achteraf

Draai het script met en zonder `SilentlyContinue` en vergelijk de duur. Controleer in het logbestand dat elke fase een logregel heeft.

> [!TIP] Werk in lange scripts per fase een logregel met tijdstip bij, bijvoorbeeld `Write-Output "$(Get-Date -Format s) 400 bestanden klaar"`. Dat werkt ook zonder scherm.
---
id: powershell-remoting-beveiligen-https-firewall-double-hop
title: PowerShell-remoting beveiligen - HTTPS, firewallbereik, rechten en double-hop
category: automatisering
subcategory: Remoting
description: WinRM/PowerShell-remoting veiliger inrichten met een HTTPS-listener, een beperkt firewallbereik, controle op wie mag verbinden en een oplossing voor het double-hop-probleem zonder CredSSP.
kind: procedure
platform: Windows Server 2016+, Windows 10/11
difficulty: gevorderd
tech: [PowerShell, WinRM, Windows Firewall]
tags: [WinRM, PSRemoting, HTTPS, poort 5986, listener, UseSSL, TrustedHosts, double hop, CredSSP, Kerberos delegation, PrincipalsAllowedToDelegateToAccount, Get-PSSessionConfiguration, Remote Management Users, remoting beveiliging, firewallbereik]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-remoting-invoke-command, winrm-enable-psremoting-troubleshooting, windows-server-jea-rollen-beperkte-beheertaken, windows-firewall-regels]
status: unverified
source: Microsoft Learn - PowerShell remoting security considerations | https://learn.microsoft.com/en-us/powershell/scripting/learn/remoting/winrmsecurity | unverified | niet live gecontroleerd
---
## Doel

PowerShell-remoting is krachtig en daarom een doelwit. Dit artikel beschrijft maatregelen om het gebruik te beperken en de verbinding te beveiligen, en legt uit hoe je het double-hop-probleem oplost zonder je wachtwoord naar de tussenserver te sturen.

## Wanneer gebruik je dit?

- Remoting staat aan op servers en je wilt weten wie en van waar er verbonden mag worden.
- Je verbindt buiten een domein (werkgroep, DMZ) en wilt TLS in plaats van TrustedHosts.
- Een script op een remote server kan een bestandsshare of AD niet benaderen terwijl hetzelfde commando lokaal wel werkt.

## Basis: wat zit er al in?

- WinRM over HTTP (poort 5985) versleutelt de inhoud van de berichten in een domein met Kerberos; HTTPS (poort 5986) versleutelt het hele kanaal met een certificaat.
- Standaard mogen alleen leden van de groepen Administrators en Remote Management Users verbinden.
- Buiten een domein vraagt Windows om `TrustedHosts`: dat is geen beveiliging maar een bevestiging dat je de host vertrouwt.

## Commando's

Wie mag verbinden en welke listeners bestaan er (alleen lezen):

```powershell safe
Get-PSSessionConfiguration | Select-Object Name, Permission
winrm enumerate winrm/config/listener
Get-LocalGroupMember -Group 'Remote Management Users'
```

Firewallregel voor WinRM beperken tot het beheernetwerk:

```powershell change admin
Get-NetFirewallRule -DisplayName 'Windows Remote Management*' | Select-Object DisplayName, Enabled, Profile
Set-NetFirewallRule -DisplayName 'Windows Remote Management (HTTP-In)' -RemoteAddress 192.168.10.0/24
```

HTTPS-listener met een certificaat aanmaken (alleen met een certificaat dat de client vertrouwt; een zelfondertekend certificaat is voor een lab):

```powershell change admin
$cert = Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.Subject -like '*srv01.contoso.local*' } | Select-Object -First 1
New-WSManInstance -ResourceURI winrm/config/Listener -SelectorSet @{ Address = '*'; Transport = 'HTTPS' } -ValueSet @{ Hostname = 'srv01.contoso.local'; CertificateThumbprint = $cert.Thumbprint }
```

Verbinden via HTTPS:

```powershell safe
Enter-PSSession -ComputerName srv01.contoso.local -UseSSL -Credential (Get-Credential)
```

Double-hop zonder CredSSP: sta de middelste server toe via resource-based constrained delegation. Dit wijzigt AD-objecten en hoort bij een goedgekeurde wijziging.

```powershell change admin
Set-ADComputer -Identity FS01 -PrincipalsAllowedToDelegateToAccount (Get-ADComputer WEB01)
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-UseSSL` | verbindt over poort 5986 en vereist een geldig servercertificaat |
| `-RemoteAddress` | beperkt de firewallregel tot een bereik |
| `PrincipalsAllowedToDelegateToAccount` | de middelste server mag namens gebruikers naar FS01 gaan |
| `CertificateThumbprint` | wijst het certificaat voor de listener aan |

## Voorbeeld

Verwachte uitvoer van de listenercontrole (verkort, voorbeeld):

```text output
Listener
    Address = *
    Transport = HTTPS
    Port = 5986
    Hostname = srv01.contoso.local
    Enabled = true
```

## Veelvoorkomende fouten

- De naam in het certificaat komt niet overeen met de naam waarmee je verbindt: de verbinding mislukt met een certificaatfout.
- CredSSP aanzetten voor het double-hop-probleem: het stuurt je referenties naar de tussenserver; liever Kerberos-delegatie.
- `TrustedHosts` op `*` zetten: elke host wordt vertrouwd.
- De HTTP-listener laten staan nadat HTTPS werkt, terwijl beleid HTTPS vereist.

## Controle achteraf

Test vanaf een beheerstation binnen en buiten het toegestane bereik en controleer dat de verbinding buiten het bereik mislukt:

```powershell safe
Test-NetConnection srv01.contoso.local -Port 5986
Test-WSMan srv01.contoso.local -UseSSL
```

> [!GEVAAR] Een foute wijziging aan de WinRM-listener of firewall kan je buitensluiten van de server. Houd een console- of out-of-band-toegang achter de hand.

> [!VERIFIEER] Controleer de exacte cmdletnamen en parameters voor delegatie in de AD-module en de eisen aan het certificaat in de actuele Microsoft-documentatie.
---
id: powershell-get-winevent-filterhashtable-bibliotheek
title: Get-WinEvent met FilterHashtable - filterbibliotheek, meerdere servers en geen-resultaat-afhandeling
category: automatisering
subcategory: Event-gestuurde taken
description: Een set herbruikbare Get-WinEvent-filters (level, tijdvenster, provider, audit failure), uitvoeren op meerdere servers en de foutmelding bij geen treffers netjes afvangen in scripts.
kind: reference
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [PowerShell, Windows Event Log]
tags: [Get-WinEvent, FilterHashtable, LogName, ProviderName, Level, StartTime, EndTime, Keywords, NoMatchingEventsFound, MaxEvents, ComputerName, audit failure, eventlog filter, snel filteren, Where-Object vermijden, logboek script]
wp: [P2-K1-W2, P2-K2-W2]
related: [powershell-get-winevent-eventdata-xml-uitlezen, powershell-eventlog-rapport-script, windows-eventlog-analyse-group-object, windows-security-event-ids-4624-4625, event-viewer-get-winevent-wevtutil]
status: unverified
source: Microsoft Learn - Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd
---
## Doel

`Get-WinEvent -FilterHashtable` laat de logboekservice zelf filteren. Dat is veel sneller dan alle events ophalen en daarna met `Where-Object` filteren. Dit artikel geeft een kleine bibliotheek van filters en laat zien hoe je ze in scripts veilig gebruikt.

## Wanneer gebruik je dit?

- Een script moet snel de fouten van de laatste 24 uur ophalen.
- Je controleert meerdere servers op dezelfde gebeurtenis.
- Je wilt dat een script niet crasht als er niets is gevonden.

## Sleutels van de hashtable

| Sleutel | Betekenis |
| --- | --- |
| `LogName` | naam van het logboek, bijvoorbeeld `System`, `Application`, `Security` |
| `ProviderName` | bron van de gebeurtenis |
| `Id` | een of meer event-ID's |
| `Level` | 1 kritiek, 2 fout, 3 waarschuwing, 4 informatie, 5 uitgebreid |
| `StartTime` / `EndTime` | tijdvenster als `[datetime]` |
| `Keywords` | bijvoorbeeld auditresultaat (zie het veld in het event) |

## Commando's

Fouten en kritieke gebeurtenissen van de laatste 24 uur:

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 1,2; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 50 |
    Select-Object TimeCreated, Id, ProviderName, Message
```

Meerdere ID's in een bepaald venster (herstarts en onverwachte afsluitingen):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Id = 41, 1074, 6005, 6006, 6008; StartTime = (Get-Date).AddDays(-7) } |
    Select-Object TimeCreated, Id, ProviderName
```

Gefaalde aanmeldingen in het Security-logboek (admin vereist):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4625; StartTime = (Get-Date).AddHours(-1) } -MaxEvents 20
```

Geen treffers netjes afvangen en meerdere servers doorlopen:

```powershell safe
$servers = 'SRV-DC01', 'SRV-FS01', 'SRV-WEB01'
foreach ($s in $servers) {
    try {
        Get-WinEvent -ComputerName $s -FilterHashtable @{ LogName = 'Application'; Level = 2; StartTime = (Get-Date).AddHours(-12) } -ErrorAction Stop |
            Select-Object @{n='Server';e={$s}}, TimeCreated, Id, ProviderName
    }
    catch [System.Exception] {
        if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') {
            Write-Output "$s : geen events gevonden"
        }
        else {
            Write-Warning "$s : $($_.Exception.Message)"
        }
    }
}
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-MaxEvents` | beperkt het aantal teruggegeven events |
| `-ComputerName` | haalt events op van een andere computer (vereist toegang tot het logboek op afstand) |
| `-ErrorAction Stop` | maakt van "niets gevonden" een afvangbare fout |
| `-Oldest` | oudste eerst (alleen bij bestandslogboeken) |

## Voorbeeld

Verwachte uitvoer voor een server zonder fouten:

```text output
SRV-DC01 : geen events gevonden
```

## Veelvoorkomende fouten

- Zonder `-ErrorAction` toont `Get-WinEvent` een rode foutmelding "No events were found that match the specified selection criteria" terwijl dat gewoon een leeg resultaat betekent.
- `StartTime` als tekst doorgeven in een andere datumnotatie: gebruik `Get-Date` en `[datetime]`.
- Het Security-logboek lezen zonder administratorrechten: toegang geweigerd.
- Remote lezen terwijl de firewall "Remote Event Log Management" blokkeert.
- Een `Where-Object` op `Message` gebruiken voor grote logboeken: eerst met de hashtable beperken.

## Controle achteraf

Vergelijk een resultaat met Logboeken (Event Viewer) op dezelfde machine en hetzelfde tijdstip. Het aantal events moet overeenkomen.

> [!TIP] Bewaar je filters als hashtables in een configuratiebestand of module, zodat een team dezelfde definities van "fout" gebruikt.
---
id: powershell-cim-sessies-dcom-wsman-invoke-cimmethod
title: CIM-sessies, DCOM of WSMan en acties met Invoke-CimMethod
category: automatisering
subcategory: CIM en WMI
description: Klassen en namespaces verkennen met Get-CimClass, op afstand werken met New-CimSession (WSMan of DCOM voor oudere systemen) en acties uitvoeren met Invoke-CimMethod.
kind: procedure
platform: Windows 10/11, Windows Server, Windows PowerShell 5.1 en PowerShell 7
difficulty: gevorderd
tech: [PowerShell, CIM, WMI, WinRM]
tags: [New-CimSession, New-CimSessionOption, Get-CimClass, Invoke-CimMethod, Get-CimInstance, Remove-CimSession, DCOM, WSMan, namespace, root\cimv2, Win32_Process, Win32_Service, Win32_OperatingSystem, remote WMI, CIM recepten]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-cim-wmi-systeeminventaris, powershell-register-cimindicationevent-wmi-events, powershell-remoting-invoke-command, winrm-enable-psremoting-troubleshooting]
status: unverified
source: Microsoft Learn - CimCmdlets | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/ | unverified | niet live gecontroleerd
---
## Doel

Naast `Get-CimInstance` bieden de CIM-cmdlets sessies, klasseverkenning en methoden. Daarmee kun je op afstand werken, ook op oudere systemen zonder WinRM, en acties uitvoeren zoals het starten van een service.

## Wanneer gebruik je dit?

- Je weet niet welke klasse de gezochte gegevens bevat.
- Een oudere server heeft geen WinRM maar wel DCOM/RPC.
- Je wilt hetzelfde commando op meerdere machines hergebruiken met een sessie.

## Commando's

Klassen verkennen (alleen lezen):

```powershell safe
Get-CimClass -Namespace root\cimv2 -ClassName *Network* | Select-Object CimClassName
Get-CimClass -ClassName Win32_Service | Select-Object -ExpandProperty CimClassMethods | Select-Object Name
```

Een sessie via WSMan (standaard) en via DCOM:

```powershell safe
$wsman = New-CimSession -ComputerName SRV-FS01
$opt   = New-CimSessionOption -Protocol Dcom
$dcom  = New-CimSession -ComputerName SRV-OLD01 -SessionOption $opt

Get-CimInstance -CimSession $wsman -ClassName Win32_OperatingSystem |
    Select-Object CSName, Caption, LastBootUpTime
Get-CimInstance -CimSession $dcom -ClassName Win32_LogicalDisk -Filter 'DriveType=3' |
    Select-Object DeviceID, @{n='VrijGB';e={[math]::Round($_.FreeSpace/1GB,1)}}

Remove-CimSession $wsman, $dcom
```

Een actie uitvoeren: de service `Spooler` starten.

```powershell change admin
Get-CimInstance -ClassName Win32_Service -Filter "Name='Spooler'" |
    Invoke-CimMethod -MethodName StartService
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-CimSession` | gebruikt een bestaande sessie, handig voor meerdere aanroepen |
| `New-CimSessionOption -Protocol Dcom` | gebruikt DCOM in plaats van WSMan |
| `-Filter` | WQL-filter op de server, zoals `DriveType=3` |
| `Invoke-CimMethod -MethodName` | roept een methode van de klasse of instantie aan |
| `ReturnValue` | 0 betekent meestal geslaagd; andere codes staan in de documentatie van de methode |

## Voorbeeld

Verwachte uitvoer van `StartService` (voorbeeld):

```text output
ReturnValue PSComputerName
----------- --------------
          0
```

## Veelvoorkomende fouten

- Verbinden met `-ComputerName` naar een systeem zonder WinRM: foutmelding over de WS-Management-service. Gebruik een DCOM-sessie of schakel WinRM in.
- DCOM geblokkeerd door de firewall (RPC-poorten): zie het firewallartikel.
- `ReturnValue` negeren: een methode kan een foutcode teruggeven zonder een PowerShell-fout.
- Sessies niet sluiten in een lus: gebruik `Remove-CimSession`.
- `Win32_Process` `Create` voor het starten van programma's op afstand: het proces draait zonder interactieve sessie en zonder scherm.

## Controle achteraf

```powershell safe
Get-Service Spooler
```

> [!LET OP] Methoden als `StartService` of `Terminate` wijzigen de toestand van een systeem. Test op een testserver en gebruik een eigen wijzigingsproces.
---
id: powershell-register-andere-gebruikers-hive-laden
title: Registerwaarden van andere gebruikers en het standaardprofiel aanpassen met reg load
category: automatisering
subcategory: Registry-automatisering
description: HKCU-instellingen voor andere gebruikers en voor nieuwe profielen wijzigen door NTUSER.DAT te laden onder HKEY_USERS, inclusief een veilige volgorde en het correct ontladen.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [PowerShell, Registry, Windows]
tags: [HKCU, HKU, HKEY_USERS, NTUSER.DAT, reg load, reg unload, default user, standaardprofiel, ProfileList, SID, New-PSDrive, Set-ItemProperty, per-user instellingen, hive, register automatisering]
wp: [P2-K1-W2, P2-K1-W3]
related: [register-veilig-wijzigen-powershell-backup, windows-register-reg-commando, powershell-geinstalleerde-software-inventaris, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
status: unverified
source: Microsoft Learn - reg load | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/reg-load | unverified | niet live gecontroleerd
---
## Doel

`HKCU` verwijst altijd naar de ingelogde gebruiker. Wil je als beheerder instellingen voor een andere gebruiker of voor alle toekomstige gebruikers wijzigen, dan werk je via `HKEY_USERS`. Als de gebruiker niet is ingelogd, laad je zijn `NTUSER.DAT` tijdelijk als hive.

## Wanneer gebruik je dit?

- Een instelling uitrollen voor gebruikers die al een profiel hebben.
- Het standaardprofiel (`C:\Users\Default`) aanpassen zodat nieuwe gebruikers de instelling krijgen.
- Een script draait als SYSTEM en kan `HKCU` niet gebruiken.

## Commando's

Bekijk de profielen en SID's, en welke hives al geladen zijn (alleen lezen):

```powershell safe
Get-ChildItem 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList' |
    ForEach-Object { Get-ItemProperty $_.PSPath } |
    Select-Object PSChildName, ProfileImagePath
Get-ChildItem 'Registry::HKEY_USERS' | Select-Object Name
```

Ingelogde gebruiker: de SID staat al onder `HKEY_USERS`, wijzig direct:

```powershell change
$sid = 'S-1-5-21-1111111111-2222222222-3333333333-1105'
Set-ItemProperty -Path "Registry::HKEY_USERS\$sid\Software\Contoso" -Name 'Thema' -Value 'Donker'
```

Gebruiker niet ingelogd: hive laden, aanpassen, ontladen.

```powershell change admin
reg load HKU\TempUser C:\Users\jjansen\NTUSER.DAT
New-Item -Path 'Registry::HKEY_USERS\TempUser\Software\Contoso' -Force | Out-Null
Set-ItemProperty -Path 'Registry::HKEY_USERS\TempUser\Software\Contoso' -Name 'Thema' -Value 'Donker'
[gc]::Collect()
reg unload HKU\TempUser
```

Standaardprofiel voor nieuwe gebruikers:

```powershell change admin
reg load HKU\DefaultTemplate C:\Users\Default\NTUSER.DAT
Set-ItemProperty -Path 'Registry::HKEY_USERS\DefaultTemplate\Software\Contoso' -Name 'Thema' -Value 'Donker' -ErrorAction Stop
[gc]::Collect()
reg unload HKU\DefaultTemplate
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `reg load HKU\<naam> <bestand>` | laadt een hive onder een tijdelijke naam |
| `reg unload HKU\<naam>` | ontlaadt hem en schrijft wijzigingen weg |
| `Registry::HKEY_USERS\...` | pad naar de hive via de registerprovider |
| `[gc]::Collect()` | geeft open handles van PowerShell vrij zodat ontladen lukt |

## Voorbeeld

Verwachte uitvoer van `reg load` (voorbeeld):

```text output
De bewerking is voltooid.
```

## Veelvoorkomende fouten

- `reg load` op een profiel waarvan de gebruiker nog is ingelogd: "Het proces heeft geen toegang tot het bestand, omdat het door een ander proces wordt gebruikt".
- `reg unload` zonder eerst `[gc]::Collect()`: "Toegang geweigerd" omdat PowerShell nog een handle op de hive heeft.
- Op het standaardprofiel een waarde schrijven die alleen voor een specifieke Windows-versie klopt: test op een nieuw profiel.
- `HKCU:` gebruiken in een script dat als SYSTEM draait: dat wijst naar het SYSTEM-profiel.

## Controle achteraf

Meld je aan als de gebruiker of als een nieuw aangemaakt testaccount en lees de waarde uit:

```powershell safe
Get-ItemProperty -Path 'HKCU:\Software\Contoso' -Name Thema
```

> [!WAARSCHUWING] Maak een back-up van `NTUSER.DAT` of exporteer de sleutel (`reg export`) voordat je een profiel wijzigt. Een beschadigd standaardprofiel treft elke nieuwe gebruiker.
---
id: powershell-pending-reboot-uptime-controle
title: Wacht een machine op een herstart? Pending-reboot en uptime controleren in een script
category: automatisering
subcategory: Updates en patching
description: Op een of meer computers controleren of een herstart nodig is (CBS, Windows Update, bestandsbewerkingen) en hoe lang de machine al draait, als voorbereiding op onderhoud.
kind: script
platform: Windows 10/11, Windows Server
difficulty: gevorderd
tech: [PowerShell, Registry, CIM]
tags: [pending reboot, herstart nodig, uptime, LastBootUpTime, RebootPending, RebootRequired, PendingFileRenameOperations, Component Based Servicing, Win32_OperatingSystem, onderhoud, patching, herstart controle, reboot required]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-pswindowsupdate-module-third-party, windows-update-fouten-diagnosepad, powershell-remoting-invoke-command, windows-server-patchniveau-inventaris-meerdere-servers]
status: unverified
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | unverified | niet live gecontroleerd
---
## Doel

Na updates of software-installaties meldt Windows een herstart via enkele plekken in het register. Een script kan die plekken lezen en de uptime tonen, zodat je gericht herstarts kunt plannen in plaats van blind te herstarten.

## Wanneer gebruik je dit?

- Voor en na een patchronde om te zien welke servers nog een herstart nodig hebben.
- Wanneer een installatie of update vastloopt met de melding dat een eerdere installatie nog op een herstart wacht.
- Voor een rapport van uptimes (bijvoorbeeld servers die al maanden draaien).

## Commando's

Lokale controle (alleen lezen). De registerpaden zijn de bekende plekken; het script meldt per bron of die aanwezig is.

```powershell safe
$cbs = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending'
$wu  = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'
$pfr = $null -ne (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager' -Name PendingFileRenameOperations -ErrorAction SilentlyContinue)
$os  = Get-CimInstance Win32_OperatingSystem

[pscustomobject]@{
    Computer         = $env:COMPUTERNAME
    CBS              = $cbs
    WindowsUpdate    = $wu
    BestandsOpdracht = $pfr
    LaatsteStart     = $os.LastBootUpTime
    UptimeDagen      = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalDays, 1)
}
```

Meerdere servers via remoting (zie het artikel over Invoke-Command):

```powershell safe
$servers = 'SRV-FS01', 'SRV-WEB01'
Invoke-Command -ComputerName $servers -ScriptBlock {
    [pscustomobject]@{
        CBS = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending'
        WU  = Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired'
    }
} | Select-Object PSComputerName, CBS, WU
```

## Parameters

| Bron | Betekenis |
| --- | --- |
| `Component Based Servicing\RebootPending` | onderdelen van Windows wachten op een herstart |
| `WindowsUpdate\Auto Update\RebootRequired` | Windows Update vraagt een herstart |
| `PendingFileRenameOperations` | bestanden worden bij het opstarten vervangen of verwijderd |
| `LastBootUpTime` | datum en tijd van de laatste start (CIM) |

> [!VERIFIEER] De lijst met registerplekken is niet uitputtend en kan per Windows-versie verschillen. Een waarde in `PendingFileRenameOperations` is niet altijd een echte herstartvraag. Gebruik de uitkomst als indicatie.

## Voorbeeld

Verwachte uitvoer (voorbeeld):

```text output
Computer         : SRV-FS01
CBS              : False
WindowsUpdate    : True
BestandsOpdracht : False
LaatsteStart     : 04-10-2026 06:12:40
UptimeDagen      : 59,3
```

## Veelvoorkomende fouten

- `Test-Path` op een pad zonder rechten: lees je het register zonder administratorrechten, dan kan een sleutel onzichtbaar zijn.
- Het resultaat beschouwen als zekerheid: sommige installatieprogramma's zetten de vlag, maar vragen geen echte herstart.
- Uptime berekenen met `Get-Date` van de beheerserver terwijl de doelmachine in een andere tijdzone staat; gebruik `LastBootUpTime` zoals CIM die teruggeeft.
- Direct herstarten op basis van het script, zonder onderhoudsvenster.

## Controle achteraf

Plan de herstart en voer het script daarna opnieuw uit: alle waarden moeten `False` zijn en de uptime laag.

> [!LET OP] Dit script herstart niets. Herstarts van productieservers horen in een onderhoudsvenster met communicatie aan gebruikers.
---
id: powershell-geordende-herstart-restart-computer-wait
title: Servers in volgorde herstarten met Restart-Computer -Wait en controle op terugkomst
category: automatisering
subcategory: Updates en patching
description: Meerdere servers één voor één herstarten met Restart-Computer, wachten tot WinRM weer reageert en controleren dat een dienst weer draait, met stop bij de eerste fout.
kind: script
platform: Windows Server 2016+, Windows PowerShell 5.1
difficulty: gevorderd
tech: [PowerShell, WinRM, Windows]
tags: [Restart-Computer, Wait, For, WinRM, PowerShell, Timeout, Delay, herstartvolgorde, onderhoudsvenster, rolling restart, herstart server, Test-WSMan, serialiseren]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-pending-reboot-uptime-controle, powershell-remoting-invoke-command, powershell-service-controle, powershell-foutafhandeling-try-catch]
status: unverified
source: Microsoft Learn - Restart-Computer | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/restart-computer | unverified | niet live gecontroleerd
---
## Doel

Meerdere servers tegelijk herstarten legt een dienst plat. Met een gecontroleerde volgorde herstart je steeds één server, wacht je tot hij terug is en controleer je de dienst voordat je doorgaat.

## Wanneer gebruik je dit?

- Een patchronde voor een webfarm of clusterknooppunten waarvan er altijd één moet blijven draaien.
- Een onderhoudsvenster met een vaste volgorde: eerst de databaseserver, dan de applicatieserver.

## Commando's

Eerst controleren of de doelen bereikbaar zijn (alleen lezen):

```powershell safe
'SRV-WEB01', 'SRV-WEB02' | ForEach-Object { [pscustomobject]@{ Server = $_; WinRM = [bool](Test-WSMan $_ -ErrorAction SilentlyContinue) } }
```

Herstarten, wachten en dienst controleren, met stop bij een fout:

```powershell danger admin
$servers = 'SRV-WEB01', 'SRV-WEB02'
foreach ($s in $servers) {
    Write-Output "$(Get-Date -Format s) herstart $s"
    Restart-Computer -ComputerName $s -Wait -For PowerShell -Timeout 600 -Delay 5 -Force -ErrorAction Stop

    $status = (Get-Service -ComputerName $s -Name W3SVC).Status
    if ($status -ne 'Running') {
        Write-Error "$s : W3SVC draait niet (status $status); stop."
        break
    }
    Write-Output "$(Get-Date -Format s) $s terug, W3SVC draait"
}
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `-Wait` | wacht tot de computer weer bereikbaar is |
| `-For PowerShell` | wacht tot PowerShell-remoting weer werkt (andere waarden zijn onder meer `Wmi`, `WinRM` en `Handle`) |
| `-Timeout 600` | maximale wachttijd in seconden |
| `-Delay 5` | controle-interval in seconden |
| `-Force` | herstart ook als gebruikers zijn ingelogd |

> [!VERIFIEER] Controleer met `Get-Help Restart-Computer -Parameter For` welke waarden jouw PowerShell-versie accepteert.

## Voorbeeld

Verwachte uitvoer (voorbeeld):

```text output
2026-12-02T22:01:10 herstart SRV-WEB01
2026-12-02T22:03:42 SRV-WEB01 terug, W3SVC draait
2026-12-02T22:03:43 herstart SRV-WEB02
2026-12-02T22:06:15 SRV-WEB02 terug, W3SVC draait
```

## Veelvoorkomende fouten

- `-Wait` zonder remoting op de doelserver: de wachtstap loopt in de timeout.
- `-Force` zonder te controleren wie er ingelogd is: gebruikerssessies worden afgebroken.
- Geen timeout: een server die niet terugkomt blokkeert het hele script.
- Herstarten buiten het onderhoudsvenster of zonder dat een back-up of snapshot bestaat.
- De dienstnaam verkeerd: `Get-Service` geeft een fout; controleer vooraf met `Get-Service -ComputerName <server> | Select-Object Name`.

## Controle achteraf

Controleer in de monitoring of beide servers weer gezond zijn en kijk in het logboek naar de herstartgebeurtenis:

```powershell safe
Get-WinEvent -ComputerName SRV-WEB01 -FilterHashtable @{ LogName = 'System'; Id = 1074, 6005; StartTime = (Get-Date).AddHours(-1) }
```

> [!GEVAAR] Dit script herstart productieservers. Voer het alleen uit met goedkeuring, in een onderhoudsvenster, en test eerst op een niet-productieomgeving.
---
id: powershell-omgevingsvariabelen-path-beheren
title: Omgevingsvariabelen en PATH veilig aanpassen met .NET en PowerShell
category: automatisering
subcategory: Windows-beheer
description: Gebruikers- en machinevariabelen lezen en instellen, een map aan PATH toevoegen zonder dubbelen of afkappen en begrijpen waarom een nieuwe waarde pas in nieuwe sessies zichtbaar is.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [PowerShell, Windows, .NET]
tags: [omgevingsvariabelen, environment variables, PATH, GetEnvironmentVariable, SetEnvironmentVariable, Machine, User, Process, setx, $env:Path, systeemvariabele, gebruikersvariabele, pad toevoegen]
wp: [P2-K1-W2, P2-K1-W3]
related: [register-veilig-wijzigen-powershell-backup, powershell-config-json-psd1-scripts, powershell-modules-psgallery-profiel]
status: unverified
source: Microsoft Learn - about_Environment_Variables | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_environment_variables | unverified | niet live gecontroleerd
---
## Doel

Omgevingsvariabelen bepalen onder meer waar Windows programma's zoekt (`PATH`). `$env:Path = ...` werkt alleen voor de huidige sessie. Wil je een blijvende wijziging, dan gebruik je de .NET-methoden met de scope `User` of `Machine`.

## Wanneer gebruik je dit?

- Een tool (Git, Python, een eigen scriptmap) moet voor alle sessies in PATH staan.
- Een script moet een instelling doorgeven aan een programma dat variabelen leest.
- Een oud `setx`-commando heeft een PATH afgekapt of dubbel gemaakt.

## Scopes

| Scope | Gedrag |
| --- | --- |
| `Process` | alleen de huidige sessie, verdwijnt na afsluiten |
| `User` | blijvend voor de gebruiker (register `HKCU\Environment`) |
| `Machine` | blijvend voor iedereen (register `HKLM`, administratorrechten nodig) |

## Commando's

Lezen en controleren op dubbelen (alleen lezen):

```powershell safe
[Environment]::GetEnvironmentVariable('Path', 'Machine') -split ';' | Where-Object { $_ }
[Environment]::GetEnvironmentVariable('Path', 'User')    -split ';' | Where-Object { $_ }
$env:Path -split ';' | Group-Object | Where-Object Count -gt 1 | Select-Object Name, Count
```

Een map aan het gebruikers-PATH toevoegen, alleen als hij er nog niet staat. Exporteer eerst de oude waarde als back-up.

```powershell change
$map  = 'C:\Beheer\Scripts'
$oud  = [Environment]::GetEnvironmentVariable('Path', 'User')
$oud | Set-Content -Path "$env:USERPROFILE\path-user-backup.txt"

$delen = @($oud -split ';' | Where-Object { $_ })
if ($delen -notcontains $map) {
    [Environment]::SetEnvironmentVariable('Path', (($delen + $map) -join ';'), 'User')
}
```

Een eenvoudige variabele instellen en weer verwijderen (met `$null`):

```powershell change
[Environment]::SetEnvironmentVariable('BEHEER_OMGEVING', 'test', 'User')
[Environment]::SetEnvironmentVariable('BEHEER_OMGEVING', $null, 'User')
```

Machinebreed (admin):

```powershell change admin
[Environment]::SetEnvironmentVariable('BEHEER_OMGEVING', 'productie', 'Machine')
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `GetEnvironmentVariable(naam, scope)` | leest een variabele uit de scope |
| `SetEnvironmentVariable(naam, waarde, scope)` | schrijft hem; `$null` verwijdert |
| `-split ';'` | splitst PATH in losse mappen |
| `$env:Path` | de waarde in de huidige sessie (samengevoegd uit Machine en User plus wijzigingen in de sessie) |

## Voorbeeld

Verwachte uitvoer van de dubbelencontrole (voorbeeld):

```text output
Name                    Count
----                    -----
C:\Program Files\Git\cmd    2
```

## Veelvoorkomende fouten

- `setx Path "%Path%;C:\Map"` gebruiken: dit voegt de machine- en gebruikerswaarden samen in een gebruikerswaarde en kan lang PATH afkappen.
- Verwachten dat een open terminal de nieuwe waarde direct ziet: start een nieuwe sessie of werk `$env:Path` ook bij.
- `Machine`-scope zonder administratorrechten: "Requested registry access is not allowed".
- Een map met een afsluitende puntkomma of dubbele puntkomma toevoegen.
- Een map toevoegen die niet bestaat of waar gewone gebruikers kunnen schrijven: dat is een veiligheidsrisico (programma's kapen).

## Controle achteraf

```powershell safe
Test-Path C:\Beheer\Scripts
powershell.exe -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','User')"
```

> [!WAARSCHUWING] Een fout in het machine-PATH kan programma's laten falen voor alle gebruikers. Bewaar altijd de oude waarde voordat je wijzigt.
---
id: powershell-snelkoppelingen-lnk-wscript-shell
title: Snelkoppelingen (.lnk) aanmaken met het WScript.Shell COM-object
category: automatisering
subcategory: Windows-beheer
description: Met PowerShell snelkoppelingen op het bureaublad of in het Startmenu maken voor een of alle gebruikers, met doel, argumenten, werkmap en pictogram, en controleren waar ze naartoe wijzen.
kind: script
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [PowerShell, COM, Windows]
tags: [snelkoppeling, shortcut, .lnk, WScript.Shell, CreateShortcut, TargetPath, WorkingDirectory, IconLocation, Arguments, bureaublad, Startmenu, All Users, CommonDesktopDirectory, GetFolderPath, uitrol]
wp: [P2-K1-W2, P2-K1-W3]
related: [software-uitrol-pilot-terugdraaiplan, msiexec-silent-install-software-uitrol, powershell-basis]
status: unverified
source: Microsoft Learn - Environment.SpecialFolder | https://learn.microsoft.com/en-us/dotnet/api/system.environment.specialfolder | unverified | niet live gecontroleerd
---
## Doel

PowerShell heeft geen eigen cmdlet voor snelkoppelingen. Met het COM-object `WScript.Shell` maak je ze wel, bijvoorbeeld als onderdeel van een software-uitrol of een nieuwe werkplek.

## Wanneer gebruik je dit?

- Na een installatie een snelkoppeling naar een webapplicatie of netwerkshare op het bureaublad zetten.
- Een snelkoppeling voor alle gebruikers in het Startmenu plaatsen.
- Bestaande snelkoppelingen controleren op een verkeerd doel.

## Commando's

Waar staan de bureaublad-mappen? (alleen lezen):

```powershell safe
[Environment]::GetFolderPath('Desktop')
[Environment]::GetFolderPath('CommonDesktopDirectory')
[Environment]::GetFolderPath('CommonPrograms')
```

Een snelkoppeling naar een netwerkshare voor alle gebruikers:

```powershell change admin
$pad = Join-Path ([Environment]::GetFolderPath('CommonDesktopDirectory')) 'Afdelingsshare.lnk'
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($pad)
$lnk.TargetPath       = 'C:\Windows\explorer.exe'
$lnk.Arguments        = '\\FS01\Afdeling'
$lnk.WorkingDirectory = 'C:\Windows'
$lnk.Description      = 'Afdelingsshare op FS01'
$lnk.IconLocation     = 'C:\Windows\System32\shell32.dll,3'
$lnk.Save()
```

Een bestaande snelkoppeling uitlezen (alleen lezen):

```powershell safe
$shell = New-Object -ComObject WScript.Shell
$l = $shell.CreateShortcut("$([Environment]::GetFolderPath('CommonDesktopDirectory'))\Afdelingsshare.lnk")
$l | Select-Object FullName, TargetPath, Arguments
```

## Parameters

| Eigenschap | Betekenis |
| --- | --- |
| `TargetPath` | programma of bestand waarnaar de snelkoppeling wijst |
| `Arguments` | argumenten voor het programma |
| `WorkingDirectory` | werkmap |
| `IconLocation` | pad naar een bestand met pictogrammen plus index |
| `Save()` | schrijft het `.lnk`-bestand |

## Voorbeeld

Verwachte uitvoer van de controle (voorbeeld):

```text output
FullName   : C:\Users\Public\Desktop\Afdelingsshare.lnk
TargetPath : C:\Windows\explorer.exe
Arguments  : \\FS01\Afdeling
```

## Veelvoorkomende fouten

- Zonder `Save()` ontstaat geen bestand.
- Naar `CommonDesktopDirectory` schrijven zonder administratorrechten: toegang geweigerd.
- Een omgevingsvariabele als `%USERPROFILE%` in `TargetPath` zetten: gebruik een volledig pad.
- Het script als SYSTEM laten draaien en `Desktop` gebruiken: dat is het bureaublad van SYSTEM, niet van een gebruiker.
- Een bestaande snelkoppeling overschrijven zonder te controleren of een gebruiker hem zelf heeft aangepast.

## Controle achteraf

Meld je als gewone gebruiker aan en controleer dat de snelkoppeling zichtbaar is en het juiste doel opent.

> [!TIP] Voor beheer van veel gebruikers zijn Group Policy Preferences (Shortcuts) of Intune vaak beter dan een script op elk systeem.
---
id: powershell-ingelogde-gebruikers-meerdere-computers
title: Ingelogde gebruikers op meerdere computers vinden met CIM en quser
category: automatisering
subcategory: Remote inventarisatie
description: Per computer bepalen wie er interactief of via RDP is ingelogd, met Win32_ComputerSystem, quser en Invoke-Command, inclusief afvang van offline machines.
kind: script
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [PowerShell, CIM, WinRM]
tags: [ingelogde gebruiker, quser, Win32_ComputerSystem, UserName, Get-CimInstance, sessies, RDP sessie, wie is ingelogd, remote inventarisatie, offline computers, Test-Connection, Test-WSMan, wake onderhoud]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-cim-wmi-systeeminventaris, windows-server-rds-sessies-beheren, powershell-remoting-invoke-command, powershell-lokale-admins-inventariseren-meerdere-pcs]
status: unverified
source: Microsoft Learn - quser | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/quser | unverified | niet live gecontroleerd
---
## Doel

Voor onderhoud wil je weten welke computers in gebruik zijn. Er zijn twee bronnen: CIM (`Win32_ComputerSystem.UserName` toont de console-gebruiker) en `quser` (toont alle sessies, ook RDP en losgekoppelde).

## Wanneer gebruik je dit?

- Voor een herstart of installatie wil je geen gebruikers onderbreken.
- Je zoekt waar een bepaalde gebruiker is ingelogd.
- Je maakt een lijst van computers die offline zijn of niet reageren.

## Commando's

CIM-aanpak voor een lijst computers, met afvang van offline machines (alleen lezen):

```powershell safe
$computers = Get-Content C:\Beheer\computers.txt
$rapport = foreach ($c in $computers) {
    if (-not (Test-Connection -ComputerName $c -Count 1 -Quiet)) {
        [pscustomobject]@{ Computer = $c; Gebruiker = '(offline)' }
        continue
    }
    try {
        $cs = Get-CimInstance -ClassName Win32_ComputerSystem -ComputerName $c -ErrorAction Stop
        [pscustomobject]@{ Computer = $c; Gebruiker = $cs.UserName }
    }
    catch {
        [pscustomobject]@{ Computer = $c; Gebruiker = "(fout: $($_.Exception.Message))" }
    }
}
$rapport | Format-Table -AutoSize
```

Alle sessies op een server, inclusief RDP:

```powershell safe
quser /server:SRV-RDS01
```

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Test-Connection -Count 1 -Quiet` | geeft `True` of `False` voor een ping |
| `Win32_ComputerSystem.UserName` | gebruiker op de console; leeg als niemand is aangemeld |
| `quser /server:` | sessielijst van een server (gebruiker, sessie, status, inactiviteitstijd) |
| `-ErrorAction Stop` | zet CIM-fouten om in afvangbare fouten |

## Voorbeeld

Verwachte uitvoer (voorbeeld):

```text output
Computer   Gebruiker
--------   ---------
PC-0101    CONTOSO\jjansen
PC-0102
PC-0103    (offline)
```

Een lege waarde betekent dat niemand op de console is ingelogd. Een RDP-sessie zie je hier niet; gebruik daarvoor `quser`.

## Veelvoorkomende fouten

- `UserName` voor RDP-gebruikers verwachten: dat veld toont alleen de console-gebruiker.
- Een ping die wordt geblokkeerd door de firewall als "offline" beschouwen: gebruik desnoods `Test-WSMan`.
- `quser` zonder rechten op de doelserver: foutmelding "Toegang geweigerd".
- Een lijst met onvolledige namen of oude computers uit AD gebruiken.
- Het resultaat als zekerheid zien: een gebruiker kan zich net hebben aangemeld.

## Controle achteraf

Controleer een paar machines handmatig met `query user` op de computer zelf en vergelijk met het rapport.

> [!LET OP] Het zijn gegevens over personen. Gebruik ze alleen voor beheerdoelen en bewaar de uitvoer niet langer dan nodig.
---
id: powershell-scriptbeheer-team-git-module-review
title: Scripts beheren in een team - mapstructuur, Git, versies en reviewchecklist
category: automatisering
subcategory: Scriptbeheer
description: Een werkafspraak voor een beheerteam om PowerShell-scripts te bewaren en te onderhouden met een vaste mapindeling, Git, module-versies, reviewchecklist en een scheiding tussen test en productie.
kind: reference
platform: Windows en PowerShell 5.1/7, Git
difficulty: gevorderd
tech: [PowerShell, Git, PSScriptAnalyzer, Pester]
tags: [scriptbeheer, team, Git, module, psd1, versie, semver, reviewchecklist, code review, PSScriptAnalyzer, Pester, repository, test en productie, change, scripts delen, #Requires]
wp: [P2-K1-W2, P2-K2-W1, P2-K2-W2]
related: [git-branching-merge-pull-request-workflow, powershell-pester-beheerscripts-testen, powershell-config-json-psd1-scripts, powershell-authenticode-script-ondertekenen, powershell-modules-psgallery-profiel]
status: unverified
source: Microsoft Learn - PowerShell scripting overview | https://learn.microsoft.com/en-us/powershell/scripting/overview | unverified | niet live gecontroleerd
---
## Doel

Scripts op een netwerkshare met namen als `script-def-v2-nieuw.ps1` leiden tot fouten: niemand weet welke versie draait en wie wat heeft gewijzigd. Dit artikel geeft een eenvoudige, controleerbare werkwijze voor een beheerteam.

## Wanneer gebruik je dit?

- Meer dan een persoon onderhoudt scripts die in productie draaien.
- Een script is kritiek geworden (back-up, onboarding) en moet reproduceerbaar zijn.
- Je wilt dat wijzigingen worden gecontroleerd voordat ze op servers komen.

## Voorgestelde mapstructuur

| Pad | Inhoud |
| --- | --- |
| `scripts/` | losse beheerscripts per taak |
| `modules/Bedrijf.Beheer/` | herbruikbare functies met `.psm1` en `.psd1` |
| `tests/` | Pester-tests |
| `config/` | voorbeeldconfiguratie (`.psd1` of `.json`), geen geheimen |
| `docs/` | beschrijving, runbook, wijzigingslog |

## Afspraken

1. Alles staat in Git, ook kleine scripts; elke wijziging gaat via een branch en een pull request.
2. Geen wachtwoorden of sleutels in de repository; gebruik een kluis of versleutelde credentials.
3. Elk script start met `#Requires -Version 5.1` en vermeldt zo nodig `#Requires -Modules ActiveDirectory` en `#Requires -RunAsAdministrator`.
4. Scripts die wijzigen ondersteunen `-WhatIf` (`[CmdletBinding(SupportsShouldProcess)]`).
5. Versienummer in het `.psd1`-manifest: hoofdversie bij brekende wijzigingen, tweede getal voor nieuwe functies, derde voor fixes.
6. Productie draait vanaf een goedgekeurde, getagde versie, niet vanaf de werkmap van een beheerder.

## Commando's

Statische controle en tests voor een pull request:

```powershell safe
Invoke-ScriptAnalyzer -Path .\scripts -Recurse -Severity Warning, Error
Invoke-Pester -Path .\tests
Test-ModuleManifest -Path .\modules\Bedrijf.Beheer\Bedrijf.Beheer.psd1
```

Een versie taggen en publiceren aan het team:

```powershell change
git tag -a v1.4.0 -m "Offboarding-script met groepsexport"
git push origin v1.4.0
```

## Reviewchecklist

- Doet het script wat de beschrijving zegt, en niets extra's?
- Is er een `-WhatIf` of dry-run, en is die getest?
- Zijn paden, servernamen en domeinnamen parameters en geen vaste waarden?
- Worden fouten afgevangen en gelogd (zie het artikel over transcripts)?
- Zijn er geen geheimen in code of voorbeelden?
- Zijn nieuwe afhankelijkheden (modules, third-party) goedgekeurd?
- Is een terugdraaipad beschreven?

## Parameters

| Onderdeel | Betekenis |
| --- | --- |
| `Invoke-ScriptAnalyzer` | controleert op onveilige en verouderde constructies (module PSScriptAnalyzer) |
| `Invoke-Pester` | draait de tests |
| `Test-ModuleManifest` | controleert een module-manifest |
| `git tag -a` | maakt een geannoteerde tag voor een release |

## Voorbeeld

Een regel in de wijzigingslog (voorbeeld):

```text output
v1.4.0 2026-12-02 Offboarding: groepen exporteren voor verplaatsen (PR #38, review: J. de Vries)
```

## Veelvoorkomende fouten

- Direct op de productiebron bewerken: de wijziging is niet gecontroleerd en niet terug te draaien.
- Alleen de laatste versie bewaren: een oudere versie terugzetten kan dan niet.
- Een gedeelde beheeraccount in scripts hardcoden.
- PSScriptAnalyzer en Pester niet in de pull request opnemen.

## Controle achteraf

Pak een willekeurig script op productie en beantwoord: welke versie is dit, wie heeft het goedgekeurd, wat is het terugdraaipad? Als dat niet lukt, ontbreekt een afspraak.

> [!TIP] Begin klein: Git, een mappenstructuur en een reviewregel leveren al het meeste op. Voeg tests en ondertekening later toe.
---
id: oefening-remote-inventarisatie-computers-csv
title: Oefenopdracht - remote inventarisatie van computers naar CSV met uitwerking
category: automatisering
subcategory: Oefeningen
description: Opdracht en uitwerking om van een lijst computers hardware, besturingssysteem, schijfruimte en laatste opstarttijd te verzamelen, offline machines af te vangen en het resultaat naar CSV te schrijven.
kind: procedure
platform: Windows 10/11, Windows Server, PowerShell 5.1
difficulty: gevorderd
tech: [PowerShell, CIM, CSV]
tags: [oefening, opdracht, uitwerking, remote inventarisatie, Get-CimInstance, Win32_BIOS, Win32_OperatingSystem, Win32_LogicalDisk, Export-Csv, offline afvangen, try catch, rapport, labopdracht, mbo]
wp: [P2-K1-W2, P2-K1-W3]
related: [powershell-cim-wmi-systeeminventaris, powershell-cim-sessies-dcom-wsman-invoke-cimmethod, powershell-pscustomobject-rapporten-bouwen, powershell-foutafhandeling-try-catch]
status: unverified
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | unverified | niet live gecontroleerd
---
## Doel

Een veelvoorkomende beheeropdracht: een inventarisatie van een groep computers. Deze oefenopdracht laat je een script bouwen dat van elke computer een regel oplevert, ook als sommige machines uit staan.

## Opdracht

Je krijgt `C:\Beheer\computers.txt` met per regel een computernaam. Schrijf een script dat per computer het volgende verzamelt:

1. Naam, fabrikant en model.
2. Serienummer (BIOS).
3. Besturingssysteem en laatste opstarttijd.
4. Totale en vrije ruimte van schijf C: in GB.

Eisen:

- Een offline of niet-bereikbare computer krijgt toch een regel met een foutmelding.
- Het resultaat gaat naar `C:\Beheer\inventaris.csv` met puntkomma als scheidingsteken.
- Het script wijzigt niets op de computers.

## Uitwerking

```powershell safe
$computers = Get-Content -Path 'C:\Beheer\computers.txt' | Where-Object { $_.Trim() }
$resultaat = foreach ($c in $computers) {
    try {
        $cs   = Get-CimInstance Win32_ComputerSystem  -ComputerName $c -ErrorAction Stop
        $bios = Get-CimInstance Win32_BIOS            -ComputerName $c -ErrorAction Stop
        $os   = Get-CimInstance Win32_OperatingSystem -ComputerName $c -ErrorAction Stop
        $disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'" -ComputerName $c -ErrorAction Stop
        [pscustomobject]@{
            Computer    = $c
            Fabrikant   = $cs.Manufacturer
            Model       = $cs.Model
            Serienummer = $bios.SerialNumber
            Besturing   = $os.Caption
            LaatsteStart = $os.LastBootUpTime
            SchijfCGB   = [math]::Round($disk.Size / 1GB, 1)
            VrijCGB     = [math]::Round($disk.FreeSpace / 1GB, 1)
            Fout        = ''
        }
    }
    catch {
        [pscustomobject]@{
            Computer = $c; Fabrikant = ''; Model = ''; Serienummer = ''; Besturing = ''
            LaatsteStart = ''; SchijfCGB = ''; VrijCGB = ''; Fout = $_.Exception.Message
        }
    }
}
$resultaat | Export-Csv -Path 'C:\Beheer\inventaris.csv' -NoTypeInformation -Delimiter ';' -Encoding UTF8
$resultaat | Format-Table Computer, Model, Besturing, VrijCGB, Fout -AutoSize
```

## Toelichting

- `Get-CimInstance -ComputerName` gebruikt WinRM; voor computers zonder WinRM is een DCOM-sessie nodig (zie het artikel over CIM-sessies).
- `-ErrorAction Stop` zorgt dat een mislukte aanroep in het `catch`-blok terechtkomt.
- `[math]::Round(... / 1GB, 1)` rekent bytes om naar GB.
- Elke computer geeft precies een object terug; daardoor past de uitvoer in een tabel.

## Voorbeeld

Verwachte uitvoer (voorbeeldwaarden):

```text output
Computer Model              Besturing                   VrijCGB Fout
-------- -----              ---------                   ------- ----
PC-0101  OptiPlex 7090      Microsoft Windows 11 Pro       182,4
PC-0102  OptiPlex 7090      Microsoft Windows 11 Pro        95,1
PC-0103                                                           Het RPC-serverproces is niet beschikbaar.
```

## Veelvoorkomende fouten

- Vier aparte aanroepen per computer zijn traag bij honderden machines: gebruik een CIM-sessie of `Invoke-Command`.
- Een lege regel in `computers.txt`: filter met `Where-Object { $_.Trim() }`.
- CSV met komma openen in een Nederlandse Excel: gebruik `-Delimiter ';'`.
- `Fout` vergeten: offline computers vallen dan stil uit het rapport.

## Controle achteraf

Open de CSV in Excel, tel het aantal regels (gelijk aan het aantal computers) en controleer twee machines handmatig.

> [!TIP] Breid de opdracht uit: voeg parallelle uitvoering toe (zie het artikel over ThrottleLimit) of een kolom voor de laatst geïnstalleerde update.
---
id: powershell-requires-statements-compatibiliteit-scripts
title: #Requires in scripts - versie, modules, edities en administratorrechten afdwingen
category: automatisering
subcategory: Scriptbeheer
description: Met #Requires-regels bovenaan een script vooraf afdwingen dat de juiste PowerShell-versie, edition, modules en administratorrechten aanwezig zijn, in plaats van halverwege een fout te krijgen.
kind: reference
platform: Windows PowerShell 5.1 en PowerShell 7
difficulty: gemiddeld
tech: [PowerShell]
tags: [#Requires, Requires, RunAsAdministrator, PSEdition, Desktop, Core, Modules, Version, compatibiliteit, scriptvoorwaarden, preflight, ScriptRequiresException, PowerShell 7, Windows PowerShell]
wp: [P2-K1-W2]
related: [powershell-ise-versus-vscode-scripteditor, powershell-scriptbeheer-team-git-module-review, powershell-advanced-functions-parameters-pipeline, powershell-modules-psgallery-profiel]
status: unverified
source: Microsoft Learn - about_Requires | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_requires | unverified | niet live gecontroleerd
---
## Doel

Een script dat halverwege faalt omdat een module ontbreekt of omdat het zonder administratorrechten draait, kan al een deel van zijn werk hebben gedaan. `#Requires` laat PowerShell **voor de uitvoering** controleren of aan de voorwaarden is voldaan.

## Wanneer gebruik je dit?

- Het script gebruikt cmdlets uit `ActiveDirectory` of `GroupPolicy`.
- Het script werkt alleen in Windows PowerShell 5.1 (bijvoorbeeld door een oude module) of alleen in PowerShell 7.
- Het script wijzigt systeeminstellingen en heeft administratorrechten nodig.

## Syntax

Zet de regels bij voorkeur bovenaan het script, zodat ze direct zichtbaar zijn. Een voorbeeld voor een beheerscript:

```powershell safe
#Requires -Version 5.1
#Requires -Modules ActiveDirectory, GroupPolicy
#Requires -RunAsAdministrator

[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Ou
)
Get-ADUser -SearchBase $Ou -Filter * | Select-Object -First 5 SamAccountName
```

Een script dat alleen in Windows PowerShell werkt of alleen in PowerShell 7:

```powershell safe
#Requires -PSEdition Desktop
```

```powershell safe
#Requires -PSEdition Core
#Requires -Version 7.0
```

## Parameters

| Regel | Betekenis |
| --- | --- |
| `#Requires -Version N` | minimale PowerShell-versie |
| `#Requires -Modules naam` | modules moeten beschikbaar zijn (worden zo nodig geladen) |
| `#Requires -PSEdition Desktop` | alleen Windows PowerShell |
| `#Requires -PSEdition Core` | alleen PowerShell 7 en nieuwer |
| `#Requires -RunAsAdministrator` | sessie moet verhoogd zijn (alleen op Windows) |

## Voorbeeld

Wat je ziet als een vereiste ontbreekt (voorbeeld van de vorm van de melding, de exacte tekst kan verschillen):

```text output
The script 'offboarding.ps1' cannot be run because it contained a "#Requires" statement
for running as Administrator. The current Windows PowerShell session is not running as Administrator.
```

Het script start niet; er is niets uitgevoerd.

## Veelvoorkomende fouten

- `#Requires` verwachten in een functie of in code die je plakt in de console: het werkt alleen voor scriptbestanden.
- `-RunAsAdministrator` op Linux of macOS gebruiken: niet ondersteund; gebruik daar een eigen controle.
- Modules vereisen die op het doelsysteem niet bestaan, zonder dat je dat in de documentatie van het script noemt.
- Een controle op de versie zetten en vergeten dat hij niet beschermt tegen verkeerde parameters.

## Controle achteraf

Start het script in een gewone (niet-verhoogde) sessie en controleer dat het stopt voordat het iets wijzigt. Start het daarna verhoogd.

> [!TIP] Combineer `#Requires` met een korte uitleg in de commentaarkop van het script, zodat het team ziet waarom een voorwaarde er staat.
