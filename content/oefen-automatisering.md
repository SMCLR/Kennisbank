---
id: oefen-auto-ps-schijfruimte
title: "Oefenopdracht: schijfruimte rapporteren met PowerShell"
category: oefenopdrachten
subcategory: PowerShell-scripts
description: "Je schrijft een kort PowerShell-script dat de vrije en totale ruimte van alle vaste schijven in gigabytes toont."
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [PowerShell, CIM]
tags: [oefenopdracht, oefening, powershell, schijfruimte, windows, cim, monitoring, beheer]
labs: [Windows 10 of 11 client, PowerShell, Computer met minstens een vaste schijf]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert met PowerShell de vrije en totale ruimte van vaste schijven uitlezen en omrekenen naar gigabytes. Zo bouw je een eerste stap naar schijfbewaking.

## De opdracht
1. Zoek uit welke CIM-klasse de logische schijven beschrijft. Gebruik de klasse Win32_LogicalDisk.
2. Filter alleen de vaste schijven. In dit filter staat DriveType 3 voor een vaste schijf.
3. Reken de waarden FreeSpace en Size om naar gigabytes, afgerond op een decimaal.
4. Controleer het resultaat in een tabel en noteer welke schijf de minste vrije ruimte heeft.

## Beoordelingscriteria
- Het script draait zonder foutmeldingen op een computer met minstens één vaste schijf.
- De getoonde waarden komen overeen met de schijfgegevens die Verkenner toont.
- Het script bevat geen vaste schijfletters, zodat het op elke computer werkt.

## Verwachte uitkomst
Een tabel met per vaste schijf de schijfletter, de vrije ruimte en de totale grootte in gigabytes. Er wordt niets op de schijven gewijzigd.

```powershell safe
Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" |
    Select-Object DeviceID,
        @{ Name = 'VrijGB'; Expression = { [math]::Round($_.FreeSpace / 1GB, 1) } },
        @{ Name = 'TotaalGB'; Expression = { [math]::Round($_.Size / 1GB, 1) } }
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-ps-services
title: "Oefenopdracht: services controleren en exporteren met PowerShell"
category: oefenopdrachten
subcategory: PowerShell-scripts
description: "Je filtert Windows-services op status en starttype en slaat het overzicht op als CSV-bestand."
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [PowerShell, CSV]
tags: [oefenopdracht, oefening, powershell, services, windows, export, csv, beheer]
labs: [Windows 10 of 11 client, PowerShell, Map Documenten voor de CSV-export]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert services filteren op eigenschappen en de uitkomst exporteren naar een bestand. Dat is handig bij een controle van de servers of werkplekken die je beheert.

## De opdracht
1. Haal alle services op met Get-Service en bekijk eerst de eigenschappen met Get-Member.
2. Filter op services die gestopt zijn maar wel automatisch starten.
3. Kies de kolommen Name, DisplayName en Status.
4. Exporteer het resultaat naar een CSV-bestand in je map Documenten en open het bestand om het te controleren.

## Beoordelingscriteria
- Het filter geeft alleen services die aan beide voorwaarden voldoen.
- Het CSV-bestand bevat een kopregel en is leesbaar in Excel.
- Het script stopt of start geen enkele service.

## Verwachte uitkomst
Een CSV-bestand met de lijst van gestopte services met automatisch starttype. Er wordt verder niets aan de services gewijzigd.

```powershell change
Get-Service |
    Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' } |
    Select-Object Name, DisplayName, Status |
    Export-Csv -Path "$env:USERPROFILE\Documents\gestopte-services.csv" -NoTypeInformation -Encoding UTF8
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-ps-functies
title: "Oefenopdracht: een herbruikbare functie met parameters schrijven"
category: oefenopdrachten
subcategory: PowerShell-scripts
description: "Je bouwt een PowerShell-functie met een verplichte parameter die het aantal bestanden in een map teruggeeft."
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [PowerShell]
tags: [oefenopdracht, oefening, powershell, functies, parameters, scripting, bestanden, herbruikbaar]
labs: [Windows 10 of 11 client, PowerShell, Eigen map met bestanden]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een functie schrijven met een verplichte parameter en een duidelijke foutafhandeling. Zo maak je code die je in meerdere scripts kunt hergebruiken.

## De opdracht
1. Maak een functie met de naam Get-BestandsAantal en voeg het attribuut CmdletBinding toe.
2. Definieer een verplichte parameter Pad van het type string.
3. Tel het aantal bestanden in de map met Get-ChildItem en het filter -File. Gebruik -ErrorAction Stop.
4. Roep de functie aan met je eigen map en controleer het resultaat met een tweede map die niet bestaat.

## Beoordelingscriteria
- De parameter Pad is verplicht en de functie vraagt er om als je hem niet opgeeft.
- Bij een map die niet bestaat geeft de functie een duidelijke foutmelding.
- De functie verandert of verwijdert geen bestanden.

## Verwachte uitkomst
De functie geeft een getal terug met het aantal bestanden in de opgegeven map. Bij een ongeldige map verschijnt een foutmelding.

```powershell safe
function Get-BestandsAantal {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)]
        [string]$Pad
    )
    (Get-ChildItem -Path $Pad -File -ErrorAction Stop).Count
}

Get-BestandsAantal -Pad "$env:USERPROFILE\Documents"
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-ps-logging
title: "Oefenopdracht: logging toevoegen aan een PowerShell-script"
category: oefenopdrachten
subcategory: PowerShell-scripts
description: "Je voegt een eenvoudige logfunctie toe aan een PowerShell-script zodat je later kunt nagaan wat er is gebeurd."
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [PowerShell, logbestand]
tags: [oefenopdracht, oefening, powershell, logging, logbestand, scripting, foutopsporing, beheer]
labs: [Windows 10 of 11 client, PowerShell, Eigen testscript]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een script voorzien van tijdstempels en berichten in een logbestand. Een log helpt bij het oplossen van problemen met geplande of automatische scripts.

## De opdracht
1. Bepaal een logpad in de map van de tijdelijke bestanden, bijvoorbeeld met Join-Path en $env:TEMP.
2. Schrijf een functie Write-Log die een tijdstempel toevoegt aan elk bericht.
3. Voeg aan het begin en einde van je script een logregel toe, zoals gestart en klaar.
4. Draai het script twee keer en open het logbestand om te zien of de regels na elkaar staan.

## Beoordelingscriteria
- Elke logregel bevat een datum en tijd in het formaat jjjj-mm-dd uu:mm:ss.
- Het logbestand groeit bij elke run en wordt niet overschreven.
- Het logpad staat op één plek in het script, zodat je het makkelijk kunt aanpassen.

## Verwachte uitkomst
Een logbestand met per run een startregel en een eindregel, elk voorzien van tijdstempel. Het bestaande bestand blijft behouden.

```powershell change
$logPad = Join-Path $env:TEMP 'oefenscript.log'

function Write-Log {
    param([string]$Bericht)
    $regel = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Bericht
    Add-Content -Path $logPad -Value $regel -Encoding UTF8
}

Write-Log -Bericht 'Script gestart'
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-bash-schijfruimte
title: "Oefenopdracht: schijfgebruik controleren met een Bash-script"
category: oefenopdrachten
subcategory: Bash-scripts
description: "Je schrijft een Bash-script dat waarschuwt wanneer een bestandssysteem boven een ingestelde drempel komt."
kind: template
platform: Linux
difficulty: beginner
tech: [Bash, df]
tags: [oefenopdracht, oefening, bash, schijfruimte, linux, monitoring, drempelwaarde, shell]
labs: [Ubuntu Server 22.04 VM, Bash, Terminal met df]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert schijfgebruik uitlezen met df en er een eenvoudige drempelcontrole aan koppelen. Dit is een veelgebruikt patroon in onderhoudsscripts op servers.

## De opdracht
1. Bekijk de uitvoer van df met de kolommen voor doel en gebruik. Gebruik --output om alleen de juiste kolommen te tonen.
2. Sla de drempel op in een variabele, bijvoorbeeld 90 procent.
3. Lees elke regel met een while-lus. Haal het percentage eruit en vergelijk het met de drempel.
4. Test je script door de drempel tijdelijk op 1 te zetten en controleer de waarschuwing.

## Beoordelingscriteria
- Het script gebruikt set -euo pipefail aan het begin.
- Het percentage wordt correct vergeleken als getal, zonder het procentteken.
- Het script verandert geen bestanden en stopt niets.

## Verwachte uitkomst
Een waarschuwingsregel per bestandssysteem dat boven de drempel zit. Als alles onder de drempel is, komt er geen uitvoer.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

drempel=90
df --output=pcent,target | tail -n +2 | while read -r pct doel; do
  gebruik=${pct%\%}
  if [ "$gebruik" -ge "$drempel" ]; then
    echo "WAARSCHUWING: $doel is voor $gebruik procent vol"
  fi
done
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-bash-argumenten
title: "Oefenopdracht: argumenten en foutafhandeling in een Bash-script"
category: oefenopdrachten
subcategory: Bash-scripts
description: "Je leest een mapnaam als argument, controleert de invoer en geeft bij fouten een duidelijke exitcode terug."
kind: template
platform: Linux
difficulty: beginner
tech: [Bash]
tags: [oefenopdracht, oefening, bash, argumenten, exitcode, foutafhandeling, shell, scripting]
labs: [Ubuntu Server 22.04 VM, Bash, Eigen testmap en testbestand]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een Bash-script werken met positionele argumenten en de juiste exitcodes. Goede invoercontrole voorkomt dat een script halverwege vastloopt.

## De opdracht
1. Controleer met $# of er precies één argument is meegegeven. Geef anders een gebruiksmelding.
2. Controleer met de test -d of het argument een bestaande map is.
3. Toon het aantal items in de map met ls en wc.
4. Draai het script zonder argument, met een bestand en met een bestaande map, en noteer de exitcode met echo $?.

## Beoordelingscriteria
- Het script stuurde foutmeldingen naar stderr, niet naar stdout.
- Elke foutsituatie geeft een eigen, niet-nul exitcode.
- Het script gebruikt het argument altijd tussen dubbele aanhalingstekens.

## Verwachte uitkomst
Bij een juiste invoer toont het script het aantal items in de map. Bij een fout stopt het met een duidelijke melding en een niet-nul exitcode.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Gebruik: $0 <map>" >&2
  exit 1
fi

if [ ! -d "$1" ]; then
  echo "Fout: $1 is geen map" >&2
  exit 2
fi

echo "Map $1 bevat $(ls -1 "$1" | wc -l) items"
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-bash-logbestanden
title: "Oefenopdracht: oude logbestanden zoeken met find"
category: oefenopdrachten
subcategory: Bash-scripts
description: "Je zoekt met find naar logbestanden die ouder zijn dan dertig dagen, zonder ze te verwijderen."
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Bash, find]
tags: [oefenopdracht, oefening, bash, find, logbestanden, opschonen, linux, onderhoud]
labs: [Ubuntu Server 22.04 VM, Bash met find, Leesrechten op /var/log]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert met find bestanden zoeken op naam, type en leeftijd. Dit is de basis voor elk opschoonscript, en je oefent hier zonder iets te verwijderen.

## De opdracht
1. Zoek eerst naar alle bestanden met de extensie .log onder /var/log. Gebruik -type f en -name.
2. Beperk de zoekactie tot bestanden die ouder zijn dan dertig dagen met -mtime +30.
3. Tel het aantal gevonden bestanden met wc -l en noteer het getal.
4. Bekijk de gevonden lijst zorgvuldig. Verwijder niets. Je zoekt alleen.

## Beoordelingscriteria
- De zoekopdracht gebruikt -type f, zodat mappen niet worden meegeteld.
- Je kunt uitleggen wat het verschil is tussen -mtime +30 en -mtime -30.
- Je hebt geen enkel bestand gewijzigd of verwijderd.

## Verwachte uitkomst
Een lijst met paden van logbestanden ouder dan dertig dagen, plus een telling. Bij beperkte rechten kan find meldingen geven over niet-leesbare mappen.

```bash safe
find /var/log -type f -name "*.log" -mtime +30 -print
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-bash-lussen
title: "Oefenopdracht: bestanden verwerken met een lus in Bash"
category: oefenopdrachten
subcategory: Bash-scripts
description: "Je loopt met een for-lus over tekstbestanden in je thuismap en toont het aantal regels per bestand."
kind: template
platform: Linux
difficulty: beginner
tech: [Bash]
tags: [oefenopdracht, oefening, bash, lussen, bestanden, wc, shell, scripting]
labs: [Ubuntu Server 22.04 VM, Bash, Eigen thuismap met tekstbestanden]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een for-lus combineren met bestandsnamen en opdrachtsubstitutie. Met dit patroon verwerk je snel veel bestanden achter elkaar.

## De opdracht
1. Maak in je thuismap drie tekstbestanden met een paar regels tekst. Gebruik een eenvoudige echo-opdracht.
2. Schrijf een for-lus die over alle bestanden met de extensie .txt loopt.
3. Tel per bestand het aantal regels met wc -l en toon de bestandsnaam met basename.
4. Controleer dat de lus ook netjes stopt wanneer er geen .txt-bestanden zijn.

## Beoordelingscriteria
- Bestandsnamen staan tussen dubbele aanhalingstekens, ook als ze spaties bevatten.
- Het script gebruikt geen ls om de bestandslijst op te halen.
- Bij een lege map geeft het script geen foutmelding maar een lege uitvoer.

## Verwachte uitkomst
Een regel per tekstbestand met de bestandsnaam en het aantal regels. Er worden geen bestanden gewijzigd.

```bash safe
#!/usr/bin/env bash
set -euo pipefail

for bestand in "$HOME"/*.txt; do
  [ -e "$bestand" ] || continue
  regels=$(wc -l < "$bestand")
  echo "$(basename "$bestand"): $regels regels"
done
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-task-schtasks
title: "Oefenopdracht: een geplande taak inspecteren met schtasks"
category: oefenopdrachten
subcategory: Taakplanning
description: "Je leest met schtasks de instellingen en de volgende starttijd van geplande taken op Windows uit."
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [schtasks, PowerShell]
tags: [oefenopdracht, oefening, taakplanning, schtasks, windows, geplande-taken, inspectie, beheer]
labs: [Windows 10 of 11 client, PowerShell, Bestaande geplande taken]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de geplande taken van Windows lezen vanaf de opdrachtregel. Dat is nodig om te zien welke automatische acties op een computer draaien.

## De opdracht
1. Open PowerShell en toon alle taken in lijstvorm met schtasks /Query /FO LIST /V.
2. Filter de uitvoer met Select-String op de regels TaskName, Status en Next Run Time.
3. Kies een taak uit de lijst en noteer de naam, de status en het tijdstip van de volgende run.
4. Vergelijk je bevindingen met de Taakplanner in het Startmenu.

## Beoordelingscriteria
- De uitvoer is beperkt tot de drie gevraagde velden.
- De genoteerde taak komt overeen met wat de Taakplanner toont.
- Je hebt geen taak gestart, gestopt of gewijzigd.

## Verwachte uitkomst
Een korte lijst van geplande taken met naam, status en volgende runtijd. Het overzicht is alleen-lezen en wijzigt niets.

```powershell safe
schtasks /Query /FO LIST /V |
    Select-String -Pattern 'TaskName|Status|Next Run Time' |
    Select-Object -First 30
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-task-aanmaken
title: "Oefenopdracht: een dagelijkse taak aanmaken en controleren"
category: oefenopdrachten
subcategory: Taakplanning
description: "Je maakt met schtasks een dagelijkse taak die een PowerShell-script start en controleert of de taak bestaat."
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [schtasks, PowerShell]
tags: [oefenopdracht, oefening, taakplanning, schtasks, dagelijks, windows, automatisering, controle]
labs: [Windows 10 of 11 client, PowerShell, Testscript schijfcheck.ps1 in map Scripts]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een geplande taak aanmaken die elke dag op een vast tijdstip een script start. Daarna controleer je of de taak goed is ingesteld.

## De opdracht
1. Schrijf een klein PowerShell-script, bijvoorbeeld C:\Scripts\schijfcheck.ps1, dat alleen een regel tekst naar een bestand schrijft.
2. Maak de taak OefenSchijfcheck aan met schtasks /Create. Gebruik /SC DAILY en een starttijd in de vroege ochtend.
3. Controleer de taak met schtasks /Query /TN OefenSchijfcheck /FO LIST.
4. Start de taak handmatig met schtasks /Run en kijk of het bestand is aangemaakt.

## Beoordelingscriteria
- De taak heeft het juiste tijdstip en de juiste frequentie.
- Het pad naar het script staat tussen aanhalingstekens in de opdracht.
- Na het handmatig starten is het verwachte resultaat zichtbaar.

## Verwachte uitkomst
Een werkende geplande taak die dagelijks draait, plus een bevestiging van de instellingen. Je verwijdert de taak daarna weer met schtasks /Delete als de oefening klaar is.

```powershell change
schtasks /Create /TN "OefenSchijfcheck" /TR "powershell.exe -NoProfile -File C:\Scripts\schijfcheck.ps1" /SC DAILY /ST 07:30
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-cron-overzicht
title: "Oefenopdracht: cron-taken lezen en beoordelen"
category: oefenopdrachten
subcategory: Taakplanning
description: "Je leest de cron-tabel van een Linux-gebruiker en leert de vijf tijdvelden te ontcijferen."
kind: template
platform: Linux
difficulty: beginner
tech: [cron, Bash]
tags: [oefenopdracht, oefening, taakplanning, cron, linux, crontab, planning, shell]
labs: [Ubuntu Server 22.04 VM, Terminal met crontab, Eigen gebruikersaccount]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de cron-tabel van een gebruiker lezen en de vijf tijdvelden van een cron-regel begrijpen. Daarmee zie je snel wanneer een taak draait.

## De opdracht
1. Toon de eigen cron-tabel met crontab -l. Als er geen tabel is, meldt het systeem dat.
2. Schrijf de vijf velden van een regel op: minuut, uur, dag van de maand, maand en dag van de week.
3. Beschrijf in een zin wat de regel 0 2 * * * betekent.
4. Beoordeel of de taken logging gebruiken. Zoek naar een doorverwijzing met > of >>.

## Beoordelingscriteria
- Je beschrijft de vijf velden in de juiste volgorde.
- Je legt het verschil uit tussen een vast tijdstip en een sterretje.
- Je wijzigt de cron-tabel niet.

## Verwachte uitkomst
Een korte beoordeling van elke cron-regel met het tijdstip en het doel van de taak. Dit is een alleen-lezen controle.

```bash safe
crontab -l
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-task-logs
title: "Oefenopdracht: uitvoer van een geplande taak vastleggen"
category: oefenopdrachten
subcategory: Taakplanning
description: "Je legt met Start-Transcript de uitvoer van een geplande PowerShell-taak vast in een logbestand."
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [PowerShell, Taakplanner]
tags: [oefenopdracht, oefening, taakplanning, logging, transcript, windows, powershell, foutopsporing]
labs: [Windows 10 of 11 client met beheerdersrechten, PowerShell, Logmap Logs op de C-schijf]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de uitvoer van een geplande taak vastleggen, zodat je achteraf kunt zien wat er is gebeurd. Een taak die op de achtergrond draait geeft zelf geen zichtbare uitvoer.

## De opdracht
1. Maak de map C:\Logs aan als die nog niet bestaat.
2. Zet Start-Transcript aan het begin van je script, met het pad C:\Logs\schijfcheck.log en de optie -Append.
3. Voeg daarna een opdracht toe die schijfgegevens verzamelt en naar de uitvoer stuurt.
4. Zet Stop-Transcript aan het einde. Draai de taak met schtasks /Run en open het logbestand.

## Beoordelingscriteria
- Het logbestand bevat de datum en tijd van de run.
- De optie -Append zorgt dat oude runs behouden blijven.
- Het script sluit het transcript altijd netjes af met Stop-Transcript.

## Verwachte uitkomst
Een logbestand dat per run de start, de uitvoer en het einde van het script bevat. Oudere regels blijven staan.

```powershell change
Start-Transcript -Path "C:\Logs\schijfcheck.log" -Append
Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType=3" |
    Select-Object DeviceID, FreeSpace, Size
Stop-Transcript
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-api-get
title: "Oefenopdracht: gegevens ophalen uit een REST-API met PowerShell"
category: oefenopdrachten
subcategory: API's en JSON
description: "Je haalt met Invoke-RestMethod gegevens op uit een REST-API en toont de eerste vijf resultaten."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [PowerShell, REST]
tags: [oefenopdracht, oefening, api, rest, powershell, json, invoke-restmethod, ophalen]
labs: [Internettoegang, PowerShell, Publieke test-API met GET-eindpunt]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een GET-verzoek sturen naar een REST-API en het antwoord als objecten gebruiken. Dit is de basis van elke integratie met een extern systeem.

## De opdracht
1. Kies een testende API die publiek en veilig is. Vervang onderstaande URL door het eindpunt dat jij gebruikt.
2. Stuur een GET-verzoek met Invoke-RestMethod en sla het antwoord op in een variabele.
3. Toon alleen de eerste vijf resultaten met Select-Object -First 5.
4. Bekijk de eigenschappen van één resultaat met Get-Member en noteer welke velden je kunt gebruiken.

## Beoordelingscriteria
- Het verzoek gebruikt alleen de methode GET en stuurt geen gegevens mee.
- Het script verwerkt het antwoord als objecten en niet als platte tekst.
- De URL staat in één variabele, zodat je het eindpunt makkelijk kunt wisselen.

## Verwachte uitkomst
Een lijst van de eerste vijf items uit de API met hun velden. Er wordt niets op de server gewijzigd.

```powershell safe
$antwoord = Invoke-RestMethod -Uri 'https://api.example.com/v1/items' -Method Get
$antwoord | Select-Object -First 5
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-json-powershell
title: "Oefenopdracht: JSON-bestand inlezen en filteren met PowerShell"
category: oefenopdrachten
subcategory: API's en JSON
description: "Je leest een JSON-configuratiebestand in met PowerShell en filtert de ingeschakelde onderdelen."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [PowerShell, JSON]
tags: [oefenopdracht, oefening, json, powershell, configuratie, filteren, convertfrom-json, bestanden]
labs: [Windows 10 of 11 client, PowerShell, Eigen config.json]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een JSON-bestand omzetten naar PowerShell-objecten en daar gericht gegevens uit halen. Zo gebruik je configuratiebestanden in je eigen scripts.

## De opdracht
1. Maak een bestand config.json met een lijst services. Elke service heeft een naam, een poort en een veld enabled met true of false.
2. Lees het bestand in met Get-Content -Raw en zet het om met ConvertFrom-Json.
3. Filter op services waarvan enabled gelijk is aan true.
4. Toon alleen de kolommen name en port en controleer het resultaat met het originele bestand.

## Beoordelingscriteria
- Het bestand wordt in één keer ingelezen met de optie -Raw.
- Het filter werkt op de boolean-waarde en niet op tekst.
- Een ongeldig JSON-bestand geeft een foutmelding en geen stille fout.

## Verwachte uitkomst
Een tabel met alleen de ingeschakelde services, met naam en poort. Het bronbestand blijft ongewijzigd.

```powershell safe
$config = Get-Content -Raw -Path '.\config.json' | ConvertFrom-Json
$config.services |
    Where-Object { $_.enabled -eq $true } |
    Select-Object name, port
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-json-jq
title: "Oefenopdracht: JSON-antwoord filteren met jq"
category: oefenopdrachten
subcategory: API's en JSON
description: "Je filtert een JSON-bestand met jq zodat alleen de naam en status per item overblijven."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [jq, JSON]
tags: [oefenopdracht, oefening, jq, json, filteren, command-line, api, shell]
labs: [Ubuntu Server 22.04 VM, jq geinstalleerd, Eigen items.json]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert met jq velden selecteren en de structuur van JSON-gegevens omvormen. Dit is handig om snel een API-antwoord leesbaar te maken in de terminal.

## De opdracht
1. Installeer jq of gebruik een versie die al op je systeem staat. Controleer dat met jq --version.
2. Maak een bestand items.json met een lijst van objecten die de velden name en status bevatten.
3. Gebruik een filter dat per item een nieuw object maakt met alleen naam en status.
4. Voeg een extra filter toe dat alleen items met status actief doorlaat.

## Beoordelingscriteria
- De uitvoer is geldige JSON of leesbare tekst, zonder ontbrekende komma's of haakjes.
- Het filter werkt op een lijst en niet alleen op het eerste item.
- Je hebt het bronbestand niet aangepast.

## Verwachte uitkomst
Een uitvoer met per actief item de velden naam en status. De uitvoer verschijnt in de terminal en het bronbestand blijft gelijk.

```bash safe
jq '.[] | {naam: .name, status: .status}' items.json
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-api-foutcodes
title: "Oefenopdracht: HTTP-statuscodes controleren bij een API-aanroep"
category: oefenopdrachten
subcategory: API's en JSON
description: "Je vangt fouten van een API-aanroep af met try en catch en toont de HTTP-statuscode in je script."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [PowerShell, HTTP]
tags: [oefenopdracht, oefening, api, http, statuscode, foutafhandeling, powershell, rest]
labs: [PowerShell, Internettoegang, Bestaand en niet-bestaand API-eindpunt]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert op te vangen wat een API terugstuurt wanneer een aanroep mislukt. Een goed script onderscheidt een ontbrekend item van een serverfout.

## De opdracht
1. Gebruik Invoke-WebRequest met de parameter -UseBasicParsing en sla het resultaat op.
2. Toon de statuscode van het antwoord met $reactie.StatusCode.
3. Zet de aanroep in een try-blok en vang de fout op in een catch-blok.
4. Test met een eindpunt dat bestaat en met een eindpunt dat niet bestaat. Noteer de verschillen in de uitvoer.

## Beoordelingscriteria
- Het script geeft bij een fout een duidelijk bericht en stopt niet zonder reden.
- De statuscode van een geslaagd verzoek is 200 of een andere 2xx-code.
- Je kunt uitleggen waarom een 404-code een ander probleem aangeeft dan een 500-code.

## Verwachte uitkomst
Bij een geslaagd verzoek verschijnt de statuscode 200. Bij een fout toont het script de foutmelding uit de catch-tak.

```powershell safe
try {
    $reactie = Invoke-WebRequest -Uri 'https://api.example.com/v1/items' -UseBasicParsing
    Write-Output "Statuscode: $($reactie.StatusCode)"
}
catch {
    Write-Output "Fout: $($_.Exception.Message)"
}
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-config-git
title: "Oefenopdracht: configuratiewijzigingen bijhouden met Git"
category: oefenopdrachten
subcategory: Configuratiebeheer
description: "Je zet een configuratiemap onder versiebeheer met Git en legt je eerste wijziging vast in een commit."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Git]
tags: [oefenopdracht, oefening, git, configuratiebeheer, versiebeheer, commit, wijzigingen, documentatie]
labs: [Git geinstalleerd, Lege testmap, Eigen nginx.conf]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een configuratiebestand onder versiebeheer brengen zodat elke wijziging traceerbaar is. Dit is de basis van configuratiebeheer.

## De opdracht
1. Maak een lege map aan en voer git init uit. Maak daarin een bestand nginx.conf met een paar regels.
2. Voeg het bestand toe aan de staging area met git add en leg het vast met een duidelijke commit-boodschap.
3. Pas een waarde in het bestand aan en bekijk de wijziging met git diff.
4. Leg de wijziging vast in een tweede commit en bekijk de geschiedenis met git log --oneline.

## Beoordelingscriteria
- Elke commit heeft een korte, begrijpelijke boodschap in het Nederlands.
- De wijziging is zichtbaar in git diff vóór het committen.
- Je hebt de geschiedenis gecontroleerd en de twee commits kunt benoemen.

## Verwachte uitkomst
Een Git-repository met twee commits en een geschiedenis die elke wijziging aan nginx.conf laat zien.

```bash change
git init
git add nginx.conf
git commit -m "Basisconfiguratie vastgelegd"
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-config-vergelijken
title: "Oefenopdracht: twee configuratiebestanden vergelijken"
category: oefenopdrachten
subcategory: Configuratiebeheer
description: "Je vergelijkt een oud en een nieuw configuratiebestand regel voor regel en leest het verschil af."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [diff, Bash]
tags: [oefenopdracht, oefening, configuratie, diff, vergelijken, wijzigingen, linux, controle]
labs: [Ubuntu Server 22.04 VM, Terminal met diff, Twee eigen testbestanden]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert twee versies van een configuratiebestand vergelijken en het verschil correct interpreteren. Zo zie je voor een uitrol precies wat er verandert.

## De opdracht
1. Maak twee bestanden: oud.conf en nieuw.conf. Zet in nieuw.conf een andere poort en een extra regel.
2. Vergelijk de bestanden met diff -u oud.conf nieuw.conf.
3. Lees de uitvoer. Regels die beginnen met een minteken zijn verwijderd en regels met een plusteken zijn toegevoegd.
4. Vergelijk dezelfde bestanden nog eens met hetzelfde bestand. Noteer de exitcode met echo $?.

## Beoordelingscriteria
- Je beschrijft het verschil in minstens twee zinnen.
- Je legt uit wat exitcode 0 en exitcode 1 bij diff betekenen.
- Je past geen van beide bestanden aan.

## Verwachte uitkomst
Een unified diff met de gewijzigde regels. Bij identieke bestanden is er geen uitvoer en is de exitcode 0.

```bash safe
diff -u oud.conf nieuw.conf
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-config-hash
title: "Oefenopdracht: integriteit van configuratiebestanden controleren met hashes"
category: oefenopdrachten
subcategory: Configuratiebeheer
description: "Je berekent een SHA256-hash van een configuratiebestand en vergelijkt die later om wijzigingen te ontdekken."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PowerShell, SHA256]
tags: [oefenopdracht, oefening, hash, sha256, integriteit, configuratie, controle, beveiliging]
labs: [Windows 10 of 11 client, PowerShell, Eigen app.config testbestand]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een hash berekenen van een bestand en die gebruiken als controlewaarde. Met een hash zie je of een bestand is veranderd, ook als de wijziging klein is.

## De opdracht
1. Maak een bestand app.config met een paar regels en bereken de SHA256-hash met Get-FileHash.
2. Noteer de hashwaarde in een tekstbestand als referentie.
3. Pas één teken in app.config aan en bereken de hash opnieuw.
4. Vergelijk de twee waarden. Ze moeten verschillen.

## Beoordelingscriteria
- Je gebruikt het algoritme SHA256 en noemt dat expliciet.
- De twee hashwaarden verschillen na een kleine wijziging.
- Je weet dat een hash alleen zegt dát een bestand veranderde, niet wát er veranderde.

## Verwachte uitkomst
Twee verschillende hashwaarden voor de twee versies van app.config. Op Linux geeft sha256sum dezelfde soort controle.

```powershell safe
Get-FileHash -Algorithm SHA256 -Path '.\app.config' | Format-List Algorithm, Hash
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-auto-config-baseline
title: "Oefenopdracht: een configuratiebaseline vastleggen en terugzetten"
category: oefenopdrachten
subcategory: Configuratiebeheer
description: "Je legt een werkende configuratie vast als Git-tag en zet een bestand daarna terug naar die versie."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Git]
tags: [oefenopdracht, oefening, git, baseline, tag, terugzetten, configuratiebeheer, herstel]
labs: [Git geinstalleerd, Eigen testrepository met nginx.conf, Terminal met git]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een vaste referentieversie van een configuratie vastleggen en daar later naar terugkeren. Een baseline maakt herstel na een fout veel eenvoudiger.

## De opdracht
1. Zorg dat je repository de werkende versie van nginx.conf bevat en alle wijzigingen zijn gecommit.
2. Maak een tag aan met de naam baseline-v1 met git tag.
3. Wijzig nginx.conf bewust naar een foutieve waarde en commit die wijziging.
4. Zet het bestand terug naar de baseline met git checkout baseline-v1 -- nginx.conf en controleer het resultaat met git diff.

## Beoordelingscriteria
- De tag wijst naar de juiste commit en heeft een duidelijke naam.
- Het bestand is na het terugzetten identiek aan de baseline.
- Je herstelt alleen het ene bestand en niet de hele repository.

## Verwachte uitkomst
Het bestand nginx.conf heeft weer de inhoud van de baseline-tag. De foutieve commit blijft in de geschiedenis staan.

```bash change
git tag baseline-v1
git checkout baseline-v1 -- nginx.conf
```

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
