---
id: oefening-gebruikers-uit-csv-validatie-dry-run
title: Oefenopdracht: gebruikers uit een CSV aanmaken met validatie en dry-run (PowerShell en Bash)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Volledige oefenopdracht met uitwerking: lokale gebruikers aanmaken uit een CSV, met invoervalidatie, testmodus, logbestand en beoordelingscriteria, in PowerShell en Bash.
kind: template
platform: Windows 10/11, Windows Server, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, CSV]
tags: [oefenopdracht, oefening, examen, gebruikers aanmaken, csv, import-csv, new-localuser, useradd, whatif, dry-run, validatie, beoordelingscriteria, exercise, bulk user creation, scripting opdracht, idempotent]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-gebruikers-uit-csv, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, powershell-csv-json-xml-verwerken, csv-parsen-problemen-delimiter-encoding-bom]
rights: Lokale beheerder (PowerShell) of root/sudo (Bash)
status: practice
source: Microsoft Learn - New-LocalUser | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/new-localuser | official | niet live gecontroleerd
source: man7.org - useradd(8) | https://man7.org/linux/man-pages/man8/useradd.8.html | official | niet live gecontroleerd
---
## Doel

Dit is een oefenopdracht met volledige uitwerking. Je leert een CSV-bestand veilig verwerken: eerst valideren, dan pas wijzigen, met een testmodus en een logbestand. Het onderwerp lijkt op het basisartikel over gebruikers uit CSV, maar hier ligt de nadruk op de eisen, de testaanpak en de beoordeling zoals bij een scriptingopdracht.

## Wanneer gebruik je dit?

- Je oefent voor een praktijkopdracht of examen waarin je een script moet schrijven en verdedigen.
- Je wilt een herbruikbaar patroon voor elke bulkimport: lezen, valideren, dry-run, uitvoeren, rapporteren.

## De opdracht

Het bestand `nieuwe-gebruikers.csv` bevat per regel een nieuwe medewerker. Schrijf een script dat:

1. De CSV inleest (scheidingsteken `;`, UTF-8).
2. Elke regel valideert: gebruikersnaam 3 tot 20 tekens, alleen kleine letters, cijfers en punt, beginnend met een letter; voor- en achternaam niet leeg.
3. Bestaande gebruikers overslaat (het script moet herhaalbaar zijn).
4. Een testmodus heeft die niets wijzigt maar wel meldt wat er zou gebeuren.
5. Per regel het resultaat naar een logbestand schrijft (aangemaakt, bestaat al, ongeldig).
6. Geen wachtwoord in het logbestand of in de scriptcode zet.

Testdata (`nieuwe-gebruikers.csv`):

```text
gebruikersnaam;voornaam;achternaam;afdeling
j.jansen;Jan;Jansen;Verkoop
p.devries;Petra;de Vries;Administratie
X;Fout;Naam;ICT
j.jansen;Jan;Jansen;Verkoop
```

Verwachte uitkomst: twee gebruikers aangemaakt, regel 3 ongeldig (te korte naam), regel 4 als dubbel overgeslagen.

## Uitwerking PowerShell

Opslaan als `Import-Gebruikers.ps1`. `SupportsShouldProcess` geeft je `-WhatIf` gratis.

```powershell change admin
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string]$CsvPath,
    [string]$LogPath = '.\import-log.csv'
)
$bytes = [byte[]]::new(12)
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$log = foreach ($r in Import-Csv -Path $CsvPath -Delimiter ';' -Encoding UTF8) {
    $naam = "$($r.gebruikersnaam)".Trim().ToLower()
    if ($naam -notmatch '^[a-z][a-z0-9.]{2,19}$' -or -not $r.voornaam -or -not $r.achternaam) {
        [pscustomobject]@{ Naam = $naam; Resultaat = 'Ongeldig' }; continue
    }
    if (Get-LocalUser -Name $naam -ErrorAction SilentlyContinue) {
        [pscustomobject]@{ Naam = $naam; Resultaat = 'Bestaat al' }; continue
    }
    if ($PSCmdlet.ShouldProcess($naam, 'Lokale gebruiker aanmaken')) {
        $rng.GetBytes($bytes)
        $wachtwoord = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        New-LocalUser -Name $naam -Password $wachtwoord -FullName "$($r.voornaam) $($r.achternaam)" -Description $r.afdeling | Out-Null
        net user $naam /logonpasswordchg:yes | Out-Null
        [pscustomobject]@{ Naam = $naam; Resultaat = 'Aangemaakt' }
    }
}
$log | Export-Csv -Path $LogPath -NoTypeInformation -Encoding UTF8
$log | Format-Table -AutoSize
```

Eerst een testrun, daarna echt:

```powershell safe
.\Import-Gebruikers.ps1 -CsvPath .\nieuwe-gebruikers.csv -WhatIf
```

```powershell change admin
.\Import-Gebruikers.ps1 -CsvPath .\nieuwe-gebruikers.csv
```

> [!LET OP] Het wachtwoord is willekeurig en wordt nergens opgeslagen. Dat is veilig, maar de gebruiker kan dan pas inloggen nadat een beheerder een wachtwoord zet. In een echte situatie spreek je de uitgifte af (bijvoorbeeld een eenmalig wachtwoord via een beveiligd kanaal).

## Uitwerking Bash

Opslaan als `import-gebruikers.sh`. Het script leest met `IFS=';'` en slaat de kopregel over. De variabele `DRYRUN=1` is de testmodus.

```bash change admin
#!/usr/bin/env bash
set -euo pipefail
csv="${1:?gebruik: $0 bestand.csv}"
log="${LOG:-./import-log.csv}"
echo "naam;resultaat" > "$log"
tail -n +2 "$csv" | while IFS=';' read -r naam voornaam achternaam afdeling; do
  naam="${naam,,}"
  if ! [[ "$naam" =~ ^[a-z][a-z0-9.]{2,19}$ ]] || [[ -z "$voornaam" || -z "$achternaam" ]]; then
    echo "$naam;ongeldig" >> "$log"; continue
  fi
  if id "$naam" &>/dev/null; then
    echo "$naam;bestaat al" >> "$log"; continue
  fi
  if [[ "${DRYRUN:-0}" == 1 ]]; then
    echo "$naam;zou aangemaakt worden" >> "$log"; continue
  fi
  useradd -m -c "$voornaam $achternaam ($afdeling)" "$naam"
  passwd -l "$naam" >/dev/null
  chage -d 0 "$naam"
  echo "$naam;aangemaakt" >> "$log"
done
cat "$log"
```

```bash safe
DRYRUN=1 sudo -E ./import-gebruikers.sh nieuwe-gebruikers.csv
```

```bash change admin
sudo ./import-gebruikers.sh nieuwe-gebruikers.csv
```

Het account blijft geblokkeerd (`passwd -l`) tot een beheerder een wachtwoord of sleutel instelt; `chage -d 0` dwingt een wachtwoordwijziging bij de eerste login af.

## Testaanpak

1. Draai eerst met testdata op een testmachine of VM, nooit op productie.
2. Draai de dry-run en controleer dat er niets is aangemaakt (`Get-LocalUser` of `getent passwd j.jansen`).
3. Draai echt en controleer het log: twee keer aangemaakt, een keer ongeldig.
4. Draai nogmaals: nu moeten alle geldige regels `Bestaat al` geven (herhaalbaarheid).
5. Test randgevallen: lege regel, spaties rond de naam, hoofdletters, een CSV met komma als scheidingsteken.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Validatie | Regex en verplichte velden gecontroleerd voor wijziging | Geen controle, fout pas bij aanmaken |
| Herhaalbaarheid | Bestaande gebruikers worden overgeslagen | Tweede run geeft fouten |
| Testmodus | Dry-run wijzigt aantoonbaar niets | Geen testmodus |
| Logging | Per regel een resultaat, zonder wachtwoorden | Geen log of wachtwoord in log |
| Geheimen | Geen wachtwoord in code | Vast wachtwoord in script |
| Foutafhandeling | Eén foute regel stopt de rest niet | Script stopt of negeert fouten stil |

## Risico's

- Een verkeerde CSV (ander scheidingsteken of encoding) maakt gebruikers met rare namen aan. Zie het artikel over CSV-problemen.
- Zonder validatie kan een gebruikersnaam met speciale tekens problemen geven in latere scripts.
- Draai het script alleen met rechten die nodig zijn en bewaar het log met beperkte toegang.

## Veelvoorkomende fouten

- `Import-Csv` zonder `-Delimiter ';'`: alle kolommen zitten in een kolom.
- Vergeten de kopregel over te slaan in Bash (`tail -n +2`).
- Geen `-Encoding UTF8`: namen met accenten worden onleesbaar.
- Het wachtwoord in het logbestand schrijven.

## Controle achteraf

Vergelijk het aantal regels in de CSV met het aantal logregels en controleer de aangemaakte accounts steekproefsgewijs.

---
id: oefening-log-analyse-top-10-ips
title: Oefenopdracht: logbestand analyseren, top 10 IP-adressen en foutcodes (PowerShell en Bash)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: uit een webserver-toegangslog de top 10 IP-adressen en HTTP-statuscodes tellen, in PowerShell en Bash, met testaanpak en beoordelingscriteria.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, awk, regex]
tags: [oefenopdracht, oefening, log analyse, top 10, ip adressen, access log, nginx, apache, group-object, sort, uniq, awk, statuscode, 404, 500, exercise, log parsing, regex]
wp: [B1-K1-W3, B1-K2-W2]
related: [bash-tekstverwerking-awk-sed-cut, powershell-sort-group-measure-select-recepten, regex-powershell-bash-praktijk, ssh-aanvallen-auth-log-analyseren-linux]
rights: Leesrechten op het logbestand
status: practice
source: GNU awk manual | https://www.gnu.org/software/gawk/manual/ | official | niet live gecontroleerd
source: Microsoft Learn - Group-Object | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/group-object | official | niet live gecontroleerd
---
## Doel

Je leert een tekstlog omzetten naar een samenvatting: welke IP-adressen doen de meeste verzoeken en hoeveel foutcodes zijn er. Dit is een klassieke beheeropdracht en een goede oefening in tellen, groeperen en sorteren.

## Wanneer gebruik je dit?

- Je moet snel zien welke clients een webserver belasten of aanvallen.
- Je oefent voor een opdracht waarin je een log moet verwerken zonder extra software.

## De opdracht

Gegeven een toegangslog in het gangbare combined-formaat (`access.log`). Maak een script dat:

1. De top 10 IP-adressen op aantal verzoeken toont, aflopend.
2. Per HTTP-statuscode het aantal verzoeken toont.
3. Het aantal 5xx-fouten apart meldt.
4. Regels die niet te parsen zijn telt en meldt, in plaats van stil te negeren.
5. Het logbestand niet wijzigt.

Testdata (`access.log`, voorbeeldwaarden):

```text
203.0.113.5 - - [01/Dec/2026:10:00:01 +0100] "GET /index.html HTTP/1.1" 200 512
203.0.113.5 - - [01/Dec/2026:10:00:02 +0100] "GET /login HTTP/1.1" 404 128
198.51.100.7 - - [01/Dec/2026:10:00:03 +0100] "POST /api HTTP/1.1" 500 64
203.0.113.9 - - [01/Dec/2026:10:00:04 +0100] "GET /index.html HTTP/1.1" 200 512
dit is een kapotte regel
```

Verwachte uitkomst: `203.0.113.5` met 2 verzoeken bovenaan, statuscodes 200 (2), 404 (1), 500 (1), een onleesbare regel.

## Uitwerking Bash

De eerste kolom is het IP-adres, de negende kolom de statuscode (bij dit formaat, gesplitst op spaties).

```bash safe
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10
```

```bash safe
awk '$9 ~ /^[0-9]{3}$/ {c[$9]++} END {for (s in c) print s, c[s]}' access.log | sort
```

```bash safe
awk '$9 ~ /^5[0-9][0-9]$/ {n++} END {print "5xx-fouten:", n+0}' access.log
```

```bash safe
awk '$9 !~ /^[0-9]{3}$/ {n++} END {print "Onleesbare regels:", n+0}' access.log
```

## Uitwerking PowerShell

Met een reguliere expressie parse je elke regel naar een object. Daarna werk je met objecten in plaats van tekst.

```powershell safe
$regex = '^(?<ip>\S+) \S+ \S+ \[(?<tijd>[^\]]+)\] "(?<req>[^"]*)" (?<status>\d{3}) (?<bytes>\S+)'
$regels = Get-Content -Path .\access.log
$ok = foreach ($r in $regels) {
    if ($r -match $regex) { [pscustomobject]@{ Ip = $Matches.ip; Status = [int]$Matches.status } }
}
"Onleesbare regels: $($regels.Count - @($ok).Count)"
$ok | Group-Object Ip | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
$ok | Group-Object Status | Sort-Object Name | Select-Object Name, Count
"5xx-fouten: $(@($ok | Where-Object Status -ge 500).Count)"
```

> [!TIP] Voor grote logs is `Get-Content` langzaam. Gebruik dan `Get-Content -ReadCount 1000` of `[System.IO.File]::ReadLines()`, of werk met awk op Linux.

## Testaanpak

1. Controleer de uitkomst met de kleine testlog hierboven: tel handmatig na.
2. Voeg een lege regel en een regel met extra spaties toe en kijk of de teller van onleesbare regels klopt.
3. Test op een echte, kopie van een log en vergelijk de top 10 met een tweede methode (bijvoorbeeld `grep -c`).
4. Meet de looptijd op een groot bestand.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Juistheid | Aantallen kloppen met handmatige telling | Afwijkende aantallen |
| Robuustheid | Onleesbare regels worden geteld en gemeld | Script crasht of negeert stil |
| Sortering | Numeriek aflopend (`sort -rn`, `Sort-Object Count -Descending`) | Alfabetisch gesorteerd (10 komt voor 2) |
| Alleen lezen | Log blijft ongewijzigd | Script schrijft in het log |
| Leesbaarheid | Duidelijke namen en korte uitleg | Eén onleesbare regel |

## Risico's

- Logs bevatten persoonsgegevens (IP-adressen). Deel de uitvoer niet onnodig.
- Het logformaat kan afwijken (aangepaste `LogFormat`): controleer eerst een regel en pas de kolomnummers of regex aan.
- Achter een proxy of load balancer staat in de log het IP van de proxy, niet van de client.

## Veelvoorkomende fouten

- Sorteren zonder `-n`: `sort | uniq -c | sort` zet 9 voor 10.
- `uniq` zonder voorafgaande `sort`: alleen aangrenzende regels worden samengevoegd.
- Kolomnummer ($9) niet controleren bij een ander logformaat.

## Controle achteraf

Tel het totaal van alle statuscodes en de onleesbare regels: samen moeten ze het aantal regels in het bestand geven.

---
id: oefening-back-up-met-rotatie
title: Oefenopdracht: back-up maken met rotatie (bewaartermijn) in PowerShell en Bash
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: een map back-uppen naar een gedateerd archief, controleren en oude back-ups verwijderen volgens een bewaartermijn, met testaanpak en beoordeling.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, tar, Compress-Archive]
tags: [oefenopdracht, oefening, backup, back-up, rotatie, retentie, bewaartermijn, tar, compress-archive, find mtime, whatif, exercise, backup rotation, retention, archief, restore test]
wp: [B1-K1-W3, B1-K2-W2]
related: [bash-backup-cron, powershell-compress-archive-logs-archiveren, powershell-oude-bestanden-opruimen-whatif, backup-testen-hersteltest-draaiboek]
rights: Leesrechten op de bron, schrijfrechten op het doel
status: practice
source: GNU tar manual | https://www.gnu.org/software/tar/manual/ | official | niet live gecontroleerd
source: Microsoft Learn - Compress-Archive | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.archive/compress-archive | official | niet live gecontroleerd
---
## Doel

Een back-up is pas bruikbaar als hij gecontroleerd is en oude kopieen niet de schijf vullen. In deze oefening schrijf je een script dat een map archiveert met datum in de naam, het archief controleert en daarna oude archieven opruimt volgens een bewaartermijn.

## Wanneer gebruik je dit?

- Je moet een eenvoudige bestandsback-up automatiseren zonder extra software.
- Je oefent het patroon maken, controleren en pas daarna verwijderen.

## De opdracht

Schrijf een script met drie parameters: bronmap, doelmap en aantal dagen bewaren (standaard 14). Het script:

1. Maakt een archief `backup-JJJJMMDD-UUMMSS` van de bronmap in de doelmap.
2. Controleert dat het archief bestaat en niet leeg is. Alleen dan gaat het door.
3. Verwijdert archieven in de doelmap die ouder zijn dan de bewaartermijn, en alleen bestanden die aan het naampatroon voldoen.
4. Heeft een testmodus voor het opruimen.
5. Eindigt met een exitcode ongelijk aan 0 bij een fout.

## Uitwerking PowerShell

```powershell change
param(
    [Parameter(Mandatory)][string]$Bron,
    [Parameter(Mandatory)][string]$Doel,
    [int]$Dagen = 14,
    [switch]$OpruimenTest
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Bron -PathType Container)) { throw "Bronmap bestaat niet: $Bron" }
New-Item -ItemType Directory -Path $Doel -Force | Out-Null
$archief = Join-Path $Doel ("backup-{0:yyyyMMdd-HHmmss}.zip" -f (Get-Date))
Compress-Archive -Path (Join-Path $Bron '*') -DestinationPath $archief
if (-not (Test-Path $archief) -or (Get-Item $archief).Length -eq 0) { throw "Archief ontbreekt of is leeg: $archief" }
Write-Output "Back-up gemaakt: $archief"
Get-ChildItem -Path $Doel -Filter 'backup-*.zip' -File |
    Where-Object LastWriteTime -lt (Get-Date).AddDays(-$Dagen) |
    Remove-Item -WhatIf:$OpruimenTest -Verbose
```

Opruiming alleen simuleren (de back-up zelf wordt wel gemaakt):

```powershell change
.\Backup-Rotatie.ps1 -Bron D:\Data -Doel E:\Backups -Dagen 14 -OpruimenTest
```

> [!INFO] De schakelaar `-OpruimenTest` simuleert alleen het verwijderen (via `-WhatIf` op `Remove-Item`); de back-up zelf wordt wel gemaakt.

## Uitwerking Bash

```bash change
#!/usr/bin/env bash
set -euo pipefail
bron="${1:?bronmap}"; doel="${2:?doelmap}"; dagen="${3:-14}"
[[ -d "$bron" ]] || { echo "Bronmap bestaat niet: $bron" >&2; exit 1; }
mkdir -p "$doel"
archief="$doel/backup-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$archief" -C "$bron" .
tar -tzf "$archief" >/dev/null           # leesbaarheid controleren
[[ -s "$archief" ]] || { echo "Archief is leeg" >&2; exit 1; }
echo "Back-up gemaakt: $archief"
find "$doel" -maxdepth 1 -type f -name 'backup-*.tar.gz' -mtime +"$dagen" -print
```

Hier staat bewust alleen `-print`: bekijk eerst wat er weg zou gaan. Als de lijst klopt, vervang je `-print` door `-delete`.

```bash danger
find /srv/backups -maxdepth 1 -type f -name 'backup-*.tar.gz' -mtime +14 -delete
```

## Testaanpak

1. Maak een testmap met enkele bestanden en draai het script. Controleer het archief met `tar -tzf` of `Expand-Archive` naar een andere map.
2. Maak oude testbestanden met een aangepaste datum (`touch -d "30 days ago" bestand` in Bash; `(Get-Item x).LastWriteTime = (Get-Date).AddDays(-30)` in PowerShell) en controleer dat alleen die verdwijnen.
3. Test een foutgeval: niet-bestaande bronmap, vol doel. De exitcode moet niet 0 zijn.
4. Doe een restore-test: pak het archief uit op een andere plek en vergelijk met de bron.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Volgorde | Eerst maken en controleren, dan pas opruimen | Opruimen voor of zonder controle |
| Beperking opruimen | Alleen bestanden met het eigen naampatroon in de doelmap | Alles in de map ouder dan N dagen |
| Testmodus | Eerst tonen wat verdwijnt | Direct verwijderen |
| Foutafhandeling | Stopt bij fout met exitcode | Gaat door na een mislukte back-up |
| Restore | Er is een herstelproef gedaan | Alleen back-up, nooit getest |

## Risico's

- Een back-up op dezelfde schijf als de bron beschermt niet tegen schijfuitval. Zet het doel op een andere schijf of locatie.
- Een foutief doelpad met `-delete` kan andere bestanden raken. Gebruik altijd `-maxdepth 1` en een naampatroon.
- Bestanden in gebruik (databases) geven een inconsistent archief. Gebruik daarvoor de back-uptool van de applicatie.

## Veelvoorkomende fouten

- Rotatie op basis van aantal dagen terwijl de back-up zelf al dagen faalt: je houdt dan geen enkele goede kopie over. Controleer dat er nog minimaal een recente back-up is voordat je verwijdert.
- `-mtime +14` betekent meer dan 14 volle dagen; gedrag rond afronding kan verrassen.

## Controle achteraf

Controleer de doelmap: de nieuwste back-up bestaat, de grootte is plausibel en het aantal oude archieven is verminderd.

---
id: csv-parsen-problemen-delimiter-encoding-bom
title: CSV-bestanden met problemen inlezen: scheidingsteken, encoding, BOM en aanhalingstekens
category: automatisering
subcategory: Gegevensformaten en parsing
description: Diagnose en oplossing voor CSV-bestanden die in een script rare resultaten geven: komma of puntkomma, UTF-8 met BOM, ANSI-tekens, regeleinden en velden met scheidingstekens, met PowerShell, Bash en Python.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, Python, CSV]
tags: [csv, delimiter, scheidingsteken, puntkomma, semicolon, komma, comma, encoding, utf-8, bom, byte order mark, utf-8-sig, ansi, windows-1252, iconv, import-csv, useculture, crlf, aanhalingstekens, quoted fields, excel, kolomnaam klopt niet, csv parsing]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-csv-json-xml-verwerken, python-csv-json-rapportage-bestanden, oefening-gebruikers-uit-csv-validatie-dry-run, powershell-gebruikers-uit-csv]
rights: Leesrechten op het bestand
status: practice
source: Microsoft Learn - Import-Csv | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/import-csv | official | niet live gecontroleerd
source: Python documentatie - csv | https://docs.python.org/3/library/csv.html | official | niet live gecontroleerd
---
## Doel

Een CSV lijkt eenvoudig, maar scripts breken vaak op details die je in Excel niet ziet. Dit artikel geeft een vast diagnosepad: eerst kijken wat er werkelijk in het bestand staat, dan pas het juiste inleescommando kiezen.

## Wanneer gebruik je dit?

- `Import-Csv` geeft objecten met een enkele eigenschap waarin alle kolommen samen zitten.
- De eerste kolomnaam bevat onzichtbare tekens, waardoor `$r.gebruikersnaam` leeg is.
- Tekens als `é` of `ë` staan er als `Ã©` of `Ã«` in.
- Een veld met een komma of een regeleinde breekt je `awk`- of `cut`-oplossing.

## De vier klassieke oorzaken

| Symptoom | Waarschijnlijke oorzaak | Oplossing |
| --- | --- | --- |
| Alle kolommen in een eigenschap | Verkeerd scheidingsteken | `-Delimiter ';'` of `-UseCulture` |
| Eerste kolomnaam onbruikbaar | BOM (bytes EF BB BF) niet herkend | Juiste encoding of BOM strippen |
| `Ã©` in plaats van `é` | UTF-8 gelezen als ANSI of omgekeerd | Encoding expliciet opgeven of converteren |
| Veld wordt afgekapt of verschuift | Scheidingsteken of regeleinde binnen aanhalingstekens | Echte CSV-parser gebruiken, geen `cut` |

Nederlandse Excel-installaties gebruiken meestal de puntkomma als lijstscheidingsteken, omdat de komma al het decimaalteken is. Een export uit zo'n omgeving is dus vaak `;`-gescheiden, ook al heet het bestand `.csv`.

## Stap 1: bekijk het bestand eerst

Toon de eerste regels en de eerste drie bytes. Een BOM herken je aan `ef bb bf`.

```bash safe
head -n 3 klanten.csv
head -c 3 klanten.csv | od -An -tx1
file -i klanten.csv
```

```powershell safe
Get-Content .\klanten.csv -TotalCount 3
[System.IO.File]::ReadAllBytes('.\klanten.csv')[0..2] | ForEach-Object { '{0:x2}' -f $_ }
```

Voorbeelduitvoer bij een bestand met BOM:

```text output
 ef bb bf
```

## Stap 2: lees met de juiste instellingen

PowerShell: geef scheidingsteken en encoding expliciet op.

```powershell safe
Import-Csv -Path .\klanten.csv -Delimiter ';' -Encoding UTF8 | Select-Object -First 3
```

Met `-UseCulture` gebruikt PowerShell het lijstscheidingsteken van de regionale instellingen van de computer. Dat werkt voor bestanden uit dezelfde omgeving, maar is niet reproduceerbaar op een andere machine. Voor een script dat elders draait is een vast `-Delimiter` beter.

> [!LET OP] Windows PowerShell 5.1 schrijft bij `Export-Csv -Encoding UTF8` een BOM, PowerShell 7 standaard niet. Gebruik je een BOM-gevoelige ontvanger, test dan beide kanten van de keten.

Heeft het bestand de oude Windows-codepagina (ANSI), dan is een conversie nodig:

```bash change
iconv -f WINDOWS-1252 -t UTF-8 klanten-ansi.csv > klanten-utf8.csv
```

BOM en Windows-regeleinden verwijderen voor een Bash-verwerking (GNU sed):

```bash change
sed -i '1s/^\xEF\xBB\xBF//; s/\r$//' klanten.csv
```

Dit wijzigt het bronbestand. Werk dus op een kopie.

Python: `utf-8-sig` leest UTF-8 met en zonder BOM, en `newline=''` laat de csv-module zelf met regeleinden in velden omgaan.

```python safe
import csv

with open("klanten.csv", newline="", encoding="utf-8-sig") as f:
    for rij in csv.DictReader(f, delimiter=";"):
        print(rij["gebruikersnaam"], rij["afdeling"])
```

## Velden met scheidingstekens en regeleinden

Een geldige CSV-regel mag `"Jansen; Piet";Verkoop` bevatten of een veld met een regeleinde tussen aanhalingstekens. Tools die per regel en per teken splitsen (`cut -d';'`, `awk -F';'`) gaan hier fout. Gebruik `Import-Csv`, de Python-csv-module of een tool die CSV echt begrijpt.

## Veelvoorkomende fouten

- De BOM met de hand uit de kolomnaam knippen in elk script in plaats van de encoding goed te zetten.
- Dezelfde CSV opslaan vanuit Excel als "CSV (door lijst gescheiden)" en als "CSV UTF-8": het zijn verschillende encodings.
- Aannemen dat de komma altijd het scheidingsteken is.
- Een lege laatste regel of spaties rond waarden niet afvangen. Gebruik `.Trim()` en sla lege regels over.

## Controle achteraf

Controleer na het inlezen het aantal records tegen het aantal gegevensregels in het bestand, de namen van de kolommen (`Get-Member` of `rij.keys()`) en een regel met een speciaal teken zoals `é`.

---
id: git-gitignore-patronen-en-gevolgde-bestanden
title: .gitignore: patronen, uitzonderingen en bestanden die al gevolgd worden
category: automatisering
subcategory: Git en versiebeheer
description: Een correct .gitignore opstellen, testen met git check-ignore en bestanden die al in Git zitten alsnog uit de index halen zonder ze van schijf te verwijderen.
kind: procedure
platform: Windows, Linux, macOS
difficulty: beginner
tech: [Git]
tags: [git, gitignore, ignore, check-ignore, rm --cached, info/exclude, core.excludesFile, patroon, negatie, wildcard, logbestanden, secrets, genegeerd bestand wordt toch gevolgd, tracked file, untracked, ls-files, gitignore global]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-basis-versiebeheer-scripts, git-voor-beheerders-workflow, git-geheim-gecommit-verhelpen-historie-opschonen]
rights: Geen
status: official
source: Git documentatie - gitignore | https://git-scm.com/docs/gitignore | official | niet live gecontroleerd
source: Git documentatie - git-check-ignore | https://git-scm.com/docs/git-check-ignore | official | niet live gecontroleerd
---
## Doel

Een `.gitignore` houdt bestanden buiten versiebeheer die er niet in thuishoren: logbestanden, tijdelijke bestanden, lokale configuratie met wachtwoorden en gegenereerde output. Het belangrijkste gevolg: een bestand dat al gevolgd wordt, wordt niet alsnog genegeerd door het toe te voegen aan `.gitignore`.

## Wanneer gebruik je dit?

- Je beheerscripts-repository bevat per ongeluk `.log`-bestanden of een `config.local.ps1`.
- Een regel in `.gitignore` lijkt niet te werken.
- Je wilt weten welke regel een bepaald bestand negeert.

## Patroonregels

| Patroon | Betekenis |
| --- | --- |
| `*.log` | alle bestanden die op `.log` eindigen, in elke map |
| `/build/` | alleen de map `build` in de hoofdmap van de repository |
| `temp/` | elke map met de naam `temp`, op elk niveau |
| `**/cache` | `cache` in elke map |
| `!belangrijk.log` | uitzondering: dit bestand toch volgen |
| `# tekst` | commentaarregel |

Een uitzondering met `!` werkt niet als een bovenliggende map zelf al is uitgesloten. Git kijkt dan niet meer in die map.

## Voorbeeld

Een `.gitignore` voor een map met beheerscripts:

```text
# lokale instellingen en geheimen
config.local.*
*.secret
.env

# uitvoer en logs
logs/*
!logs/.gitkeep
*.log

# editor en OS
.vscode/
Thumbs.db
```

Let op `logs/*` in plaats van `logs/`: zo blijft de map zelf doorzoekbaar en werkt de uitzondering voor `.gitkeep`.

## Controleren welke regel een bestand negeert

```bash safe
git check-ignore -v logs/import-2026-12-02.log
git status --ignored
```

`-v` toont het bestand, het regelnummer en het patroon dat matcht. Geeft het commando niets terug, dan wordt het bestand niet genegeerd.

## Een bestand dat al gevolgd wordt alsnog negeren

Voeg het patroon toe aan `.gitignore` en haal het bestand uit de index. Het bestand blijft op schijf staan. Eerst kijken welke gevolgde bestanden nu onder een ignore-regel vallen:

```bash safe
git ls-files -i -c --exclude-standard
```

```bash change
git rm --cached config.local.ps1
git commit -m "config.local.ps1 niet meer volgen"
```

> [!WAARSCHUWING] Heeft het bestand een geheim bevat, dan staat dat nog in de geschiedenis. Het uit de index halen is niet genoeg. Zie het artikel over gecommitte geheimen.

## Lokale en globale uitzonderingen

Niet alles hoort in de gedeelde `.gitignore`. Voor regels die alleen voor jou gelden:

```bash change
echo "mijn-notities.txt" >> .git/info/exclude
git config --global core.excludesFile ~/.gitignore_global
```

Het eerste geldt alleen voor deze repository, het tweede voor al je repositories.

## Veelvoorkomende fouten

- Een `.gitignore` met een BOM in de eerste regel: het eerste patroon werkt dan niet. Sla op als UTF-8 zonder BOM.
- `logs` zonder slash negeert ook een bestand met die naam; `logs/` alleen een map.
- Een lege map volgen is niet mogelijk; gebruik een plaatshouder zoals `.gitkeep`.
- `git add -f` forceert een genegeerd bestand toch in de index. Doe dit alleen bewust.

## Controle achteraf

`git status` toont het bestand niet meer als untracked of gewijzigd, en `git check-ignore -v` noemt de verwachte regel.

---
id: git-merge-conflicten-oplossen-stap-voor-stap
title: Git merge-conflicten oplossen: herkennen, kiezen, afronden en afbreken
category: automatisering
subcategory: Git en versiebeheer
description: Stap voor stap een merge-conflict in Git oplossen: conflictmarkeringen lezen, ours en theirs kiezen, afronden met add en commit, of veilig afbreken met merge --abort.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gemiddeld
tech: [Git]
tags: [git, merge conflict, conflict, merge-conflict, conflictmarkeringen, ours, theirs, mergetool, merge --abort, rebase, both modified, unmerged paths, diff3, conflictstyle, conflict oplossen, samenvoegen]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-branching-merge-pull-request-workflow, git-voor-beheerders-workflow, git-stash-tijdelijk-werk-opzij-zetten]
rights: Geen
status: official
source: Git documentatie - git-merge | https://git-scm.com/docs/git-merge | official | niet live gecontroleerd
source: Git documentatie - git-mergetool | https://git-scm.com/docs/git-mergetool | official | niet live gecontroleerd
---
## Doel

Een conflict ontstaat als twee branches dezelfde regels van een bestand verschillend hebben gewijzigd en Git niet kan kiezen. Dit artikel geeft een rustige volgorde om het op te lossen zonder werk kwijt te raken.

## Wanneer gebruik je dit?

- `git merge` of `git pull` meldt `CONFLICT (content): Merge conflict in ...`.
- `git status` toont `Unmerged paths` en `both modified`.
- Tijdens een `git rebase` stopt Git halverwege met een conflict.

## Stap 1: bekijk de situatie

```bash safe
git status
git diff --name-only --diff-filter=U
```

De tweede opdracht toont alleen de bestanden met een onopgelost conflict.

## Stap 2: lees de markeringen

Git zet in het bestand drie delen:

```text
<<<<<<< HEAD
$Server = 'srv-app01'
=======
$Server = 'srv-app02'
>>>>>>> feature/nieuwe-server
```

Boven `=======` staat jouw huidige branch (HEAD), eronder de branch die je samenvoegt. Verwijder alle drie de markeringsregels en laat de juiste uiteindelijke regel(s) staan. Het kan ook een combinatie van beide zijn.

Wil je ook de gemeenschappelijke oorsprong zien, zet dan de conflictstijl op `diff3`:

```bash change
git config --global merge.conflictStyle diff3
```

## Stap 3: kies of combineer

Heb je het hele bestand van een kant nodig, dan kan dat per bestand:

```bash change
git checkout --ours -- script.ps1
git checkout --theirs -- script.ps1
```

Bij een gewone merge is `ours` de branch waarop je staat. Bij een rebase is dat omgekeerd: `ours` is de branch waarop je herplaatst en `theirs` is je eigen commit. Controleer daarom na het kiezen altijd de inhoud.

## Stap 4: afronden

Na het bewerken controleer je dat er geen markeringen meer staan, test je het script en markeer je het bestand als opgelost.

```bash safe
grep -rn "^<<<<<<<\|^>>>>>>>" .
```

```bash change
git add script.ps1
git commit
```

Bij een merge opent `git commit` een voorgesteld merge-bericht; sla dat op. Bij een rebase gebruik je `git rebase --continue`.

## Afbreken

Staat het te vol of ben je de weg kwijt, ga dan terug naar de situatie van voor de merge of rebase:

```bash danger
git merge --abort
git rebase --abort
```

Gebruik het commando dat bij jouw situatie past. Niet-opgeslagen wijzigingen die je tijdens de merge zelf deed, kunnen verloren gaan.

## Conflicten voorkomen

- Trek vaak de hoofdbranch bij in je featurebranch.
- Houd wijzigingen klein en gericht.
- Spreek af wie welk bestand aanpast, en pas geen opmaak aan in bestanden die anderen bewerken.

## Veelvoorkomende fouten

- Een markeringsregel laten staan en committen: het script bevat dan syntaxfouten. Controleer met de `grep` hierboven.
- `--ours` en `--theirs` verwisselen tijdens een rebase.
- Een conflict "oplossen" door blind de eigen versie te kiezen en zo de wijziging van een collega te wissen.

## Controle achteraf

`git status` meldt geen onopgeloste paden, het script draait of slaagt zijn syntaxcontrole, en `git log --oneline --graph` toont de samenvoeging.

---
id: git-reflog-verloren-commits-herstellen
title: Git reflog: per ongeluk verloren commits en branches terughalen
category: automatisering
subcategory: Git en versiebeheer
description: Met git reflog een commit, branch of resultaat van een mislukte reset of rebase terugvinden en herstellen, inclusief de beperkingen van het reflog.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gemiddeld
tech: [Git]
tags: [git, reflog, reset --hard, verloren commit, herstellen, recover, branch verwijderd, rebase mislukt, HEAD@{1}, fsck, dangling commit, undo, terugdraaien, lost commits]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-voor-beheerders-workflow, git-ongedaan-maken-restore-reset-revert-vergelijking, git-stash-tijdelijk-werk-opzij-zetten]
rights: Geen
status: official
source: Git documentatie - git-reflog | https://git-scm.com/docs/git-reflog | official | niet live gecontroleerd
source: Git documentatie - git-fsck | https://git-scm.com/docs/git-fsck | official | niet live gecontroleerd
---
## Doel

Het reflog is het lokale logboek van waar `HEAD` en je branches naartoe zijn gewezen. Ook na `git reset --hard`, een verwijderde branch of een verkeerde rebase staan de oude commits daar vaak nog in, zodat je ze kunt terughalen.

## Wanneer gebruik je dit?

- Je deed `git reset --hard HEAD~3` en de drie commits zijn weg.
- Je verwijderde een branch met `git branch -D` die nog niet gemerged was.
- Een rebase liep mis en je wilt terug naar de toestand ervoor.

## Het reflog lezen

```bash safe
git reflog
git reflog --date=iso
git reflog show feature/nieuwe-server
```

Voorbeelduitvoer (de hashes zijn verzonnen):

```text output
a1b2c3d HEAD@{0}: reset: moving to HEAD~3
9f8e7d6 HEAD@{1}: commit: scriptlogging toegevoegd
4c5d6e7 HEAD@{2}: commit: parameter -WhatIf ondersteund
```

`HEAD@{1}` is waar `HEAD` een stap eerder stond.

## Herstellen

Veiligste werkwijze: maak een nieuwe branch op de teruggevonden commit en inspecteer die, voordat je iets verplaatst.

```bash change
git branch herstel 9f8e7d6
git log --oneline herstel
```

Weet je zeker dat de oude toestand terug moet, dan kun je je huidige branch verplaatsen:

```bash danger
git reset --hard 9f8e7d6
```

`--hard` overschrijft niet-gecommitte wijzigingen in je werkmap. Commit of stash die eerst.

Voor een verwijderde branch is het commando hetzelfde: zoek de laatste commit van die branch in `git reflog` en maak er met `git branch naam <hash>` weer een branch van.

## Beperkingen

- Het reflog is lokaal. Het wordt niet gepusht en bestaat niet op een andere computer of op de server.
- Items verlopen. Standaard bewaart Git bereikbare reflog-items 90 dagen en onbereikbare 30 dagen (instellingen `gc.reflogExpire` en `gc.reflogExpireUnreachable`). Opschoning met `git gc` kan daarna objecten verwijderen.
- Wijzigingen die nooit zijn gecommit of gestashed staan niet in het reflog en zijn niet te herstellen.

## Als het reflog niets oplevert

Zoek naar losse commits die niet meer aan een branch hangen:

```bash safe
git fsck --lost-found
```

De uitvoer toont `dangling commit`-hashes die je met `git show <hash>` kunt bekijken.

## Veelvoorkomende fouten

- Te lang wachten: na opschoning en het verlopen van items is herstel niet meer gegarandeerd.
- Op de kloon van een collega zoeken: het reflog staat alleen in de repository waar de actie is gedaan.
- `reset --hard` uitvoeren zonder eerst een herstelbranch te maken.

## Controle achteraf

`git log --oneline` toont de teruggehaalde commits, en `git diff herstel` laat zien dat er geen verschil meer is met de teruggevonden toestand.

---
id: git-stash-tijdelijk-werk-opzij-zetten
title: Git stash: onafgemaakt werk tijdelijk opzij zetten en terughalen
category: automatisering
subcategory: Git en versiebeheer
description: Wijzigingen tijdelijk wegzetten met git stash om van branch te wisselen, inclusief naamgeving, untracked bestanden, selectief stashen en het veilig terugzetten.
kind: command
platform: Windows, Linux, macOS
difficulty: beginner
tech: [Git]
tags: [git, stash, stash push, stash pop, stash apply, stash list, untracked, branch wisselen, onafgemaakt werk, work in progress, wip, stash drop, stash branch, tijdelijk opslaan]
wp: [B1-K1-W3]
related: [git-voor-beheerders-workflow, git-merge-conflicten-oplossen-stap-voor-stap, git-reflog-verloren-commits-herstellen]
rights: Geen
status: official
source: Git documentatie - git-stash | https://git-scm.com/docs/git-stash | official | niet live gecontroleerd
---
## Doel

Met `git stash` bewaar je wijzigingen in je werkmap tijdelijk, zodat je een schone toestand hebt om bijvoorbeeld snel een fout in een andere branch te herstellen. Daarna haal je je werk terug.

## Wanneer gebruik je dit?

- `git switch` of `git pull` weigert door lokale wijzigingen.
- Je moet halverwege een script even iets dringends oplossen op een andere branch.

## Commando's

Wijzigingen stashen met een duidelijke naam:

```bash change
git stash push -m "wip: logfunctie in backup-script"
```

Standaard gaan alleen gevolgde bestanden mee. Nieuwe, nog niet toegevoegde bestanden vraag je apart:

```bash change
git stash push -u -m "wip incl. nieuwe bestanden"
```

Alleen een bepaald bestand of alleen delen van een bestand:

```bash change
git stash push -m "alleen config" -- config.ps1
git stash push -p
```

Bekijken (alleen lezen):

```bash safe
git stash list
git stash show -p stash@{0}
```

Terugzetten. `pop` zet terug en verwijdert de stash; `apply` laat hem staan:

```bash change
git stash pop
git stash apply stash@{1}
```

Een stash weggooien:

```bash danger
git stash drop stash@{0}
git stash clear
```

`git stash clear` verwijdert alle stashes. Verwijderde stash-commits zijn soms nog via `git fsck --unreachable` te vinden, maar reken daar niet op.

## Werkwijze

1. `git stash push -m "omschrijving"`
2. `git switch andere-branch`, fix doen en committen.
3. `git switch terug-branch`
4. `git stash pop`

Geeft `pop` een conflict, dan blijft de stash bestaan. Los het conflict op (zie het artikel over merge-conflicten), en gooi de stash daarna pas weg.

## Een stash als aparte branch uitwerken

Wijkt je branch inmiddels sterk af, dan kun je de stash op een nieuwe branch zetten:

```bash change
git stash branch herstel-logfunctie stash@{0}
```

## Veelvoorkomende fouten

- Stashen zonder `-u` en dan merken dat een nieuw scriptbestand nog in de werkmap staat.
- Een lange stash-lijst zonder berichten: je weet niet meer wat erin zit. Geef altijd `-m` mee.
- Stash als langetermijnopslag gebruiken. Maak daarvoor een branch.

## Controle achteraf

`git stash list` toont de verwachte items en `git status` toont na `pop` je wijzigingen terug.

---
id: git-ongedaan-maken-restore-reset-revert-vergelijking
title: Git ongedaan maken: restore, reset, revert en amend vergeleken
category: automatisering
subcategory: Git en versiebeheer
description: Keuzehulp voor het ongedaan maken in Git: wijzigingen weggooien, unstagen, de laatste commit aanpassen of een gepushte commit terugdraaien, met per situatie het veilige commando.
kind: reference
platform: Windows, Linux, macOS
difficulty: gemiddeld
tech: [Git]
tags: [git, restore, reset, revert, amend, undo, ongedaan maken, terugdraaien, unstage, reset --hard, reset --soft, revert merge, force push, force-with-lease, gepushte commit, laatste commit aanpassen, keuzehulp]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-reflog-verloren-commits-herstellen, git-voor-beheerders-workflow, git-branching-merge-pull-request-workflow, git-stash-tijdelijk-werk-opzij-zetten]
rights: Geen
status: official
source: Git documentatie - git-revert | https://git-scm.com/docs/git-revert | official | niet live gecontroleerd
source: Git documentatie - git-reset | https://git-scm.com/docs/git-reset | official | niet live gecontroleerd
source: Git documentatie - git-restore | https://git-scm.com/docs/git-restore | official | niet live gecontroleerd
---
## Doel

Git heeft meerdere manieren om iets terug te draaien, met zeer verschillende gevolgen. Dit overzicht helpt je het juiste commando te kiezen, op basis van twee vragen: is de wijziging al gecommit, en is hij al gepusht?

## Wanneer gebruik je dit?

- Je hebt een script per ongeluk aangepast en wilt de oorspronkelijke versie terug.
- Je hebt het verkeerde bestand toegevoegd met `git add`.
- Een commit bevat een fout of staat nog niet gepusht en moet anders.
- Een gepushte commit veroorzaakt problemen op een gedeelde branch.

## Keuzetabel

| Situatie | Commando | Effect | Veilig? |
| --- | --- | --- | --- |
| Wijziging in werkmap weggooien | `git restore bestand` | bestand terug naar laatste commit of index | gooit werk definitief weg |
| Bestand uit staging halen | `git restore --staged bestand` | werkmap blijft gelijk | ja |
| Laatste commit aanpassen (nog niet gepusht) | `git commit --amend` | vervangt de laatste commit | alleen lokaal |
| Laatste commit ongedaan, wijzigingen houden | `git reset --soft HEAD~1` | commit weg, wijzigingen blijven gestaged | alleen lokaal |
| Idem, wijzigingen ongestaged | `git reset HEAD~1` | gelijk aan `--mixed` | alleen lokaal |
| Laatste commit en wijzigingen weg | `git reset --hard HEAD~1` | alles weg | gevaarlijk |
| Gepushte commit terugdraaien | `git revert <hash>` | nieuwe commit die het effect opheft | ja, ook op gedeelde branch |

De vuistregel: lokaal en niet gepusht mag je geschiedenis herschrijven (`reset`, `amend`). Op een gedeelde branch draai je terug met `revert`, omdat dat de geschiedenis aanvult in plaats van aanpast.

## Commando's

Eerst kijken wat er speelt:

```bash safe
git status
git diff
git log --oneline -5
```

Wijziging in een bestand weggooien en een bestand unstagen:

```bash danger
git restore script.ps1
```

```bash change
git restore --staged script.ps1
```

De laatste commit aanpassen, bijvoorbeeld een vergeten bestand toevoegen of het bericht verbeteren:

```bash change
git add vergeten.ps1
git commit --amend --no-edit
```

Een gepushte commit terugdraaien met een nieuwe commit:

```bash change
git revert 9f8e7d6
```

Een merge-commit terugdraaien vraagt om aan te geven welke ouder de hoofdlijn is:

```bash change
git revert -m 1 <hash-van-merge>
```

Daarna is het opnieuw mergen van dezelfde branch niet vanzelfsprekend, omdat Git de wijzigingen als al verwerkt ziet. Bespreek dat met je team voordat je dit doet.

## Na lokaal herschrijven toch pushen

Heb je na een `amend` of `reset` al gepusht, dan wijkt je lokale branch af van de server. Alleen op een eigen featurebranch en na overleg:

```bash danger
git push --force-with-lease
```

`--force-with-lease` weigert als iemand anders intussen heeft gepusht, en is daarom veiliger dan een kale `--force`. Gebruik het nooit op `main` of een gedeelde branch.

## Veelvoorkomende fouten

- `git reset --hard` uitvoeren met niet-gecommitte werk dat je nog wilde houden. Zet dat eerst weg met een stash.
- Op een gedeelde branch `reset` en `push --force` gebruiken: collega's krijgen conflicten en verliezen commits.
- `revert` verwarren met `reset`: revert wist niets, hij voegt een tegenovergestelde commit toe.
- Vergeten dat `restore` zonder `--staged` je werkmap overschrijft.

## Controle achteraf

`git log --oneline` toont de verwachte geschiedenis, `git status` een schone werkmap, en bij een revert bevat het script weer de oude inhoud. Bij een fout is `git reflog` je vangnet.

---
id: git-geheim-gecommit-verhelpen-historie-opschonen
title: Een geheim in Git gecommit: rouleren, uit de geschiedenis halen en afronden
category: automatisering
subcategory: Git en versiebeheer
description: Wat te doen als een wachtwoord, token of sleutel in een Git-repository is gecommit: eerst rouleren, dan de geschiedenis opschonen met git filter-repo, force-pushen en controleren.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gevorderd
tech: [Git, git-filter-repo, GitHub]
tags: [git, secret, geheim, wachtwoord gelekt, token gelekt, api key, filter-repo, git filter-repo, bfg, historie herschrijven, force push, rotatie, secret scanning, gecommit wachtwoord, sensitive data, credential leak, invert-paths, replace-text]
wp: [B1-K1-W3, B1-K2-W2]
related: [gelekte-api-sleutel-incidentprocedure, git-gitignore-patronen-en-gevolgde-bestanden, secrets-uit-scripts-houden-keuzehulp, git-tags-releases-hooks-precommit]
rights: Schrijfrechten op de repository; voor force-push vaak beheerrechten
status: practice
source: GitHub Docs - Removing sensitive data from a repository | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository | official | niet live gecontroleerd
source: git-filter-repo | https://github.com/newren/git-filter-repo | official | niet live gecontroleerd
---
## Doel

Een geheim dat in een commit heeft gestaan, staat in de geschiedenis, ook als je het bestand later verwijdert. De volgorde is daarom belangrijk: eerst ongeldig maken, dan opschonen. Opschonen alleen is nooit genoeg.

## Wanneer gebruik je dit?

- Een script met een wachtwoord, API-sleutel of token is gecommit en gepusht.
- Een scan of een collega meldt een geheim in de repository.

> [!GEVAAR] Beschouw elk gepusht geheim als gecompromitteerd. Bots scannen publieke repositories binnen korte tijd op sleutels. Rouleren gaat altijd voor het opschonen van de geschiedenis.

## Stap 1: rouleren en intrekken

1. Trek het geheim in of vervang het bij de bron (wachtwoord wijzigen, token intrekken, sleutel opnieuw uitgeven).
2. Controleer in de logging van de dienst of het geheim is gebruikt.
3. Meld het volgens je incidentproces. Zie het artikel over een gelekte API-sleutel.

## Stap 2: uit de huidige code halen

Gebruik voortaan een omgevingsvariabele, een vault of een lokaal bestand dat in `.gitignore` staat. Zie het artikel over geheimen buiten scripts.

## Stap 3: geschiedenis opschonen

`git filter-repo` is een aparte tool, geen onderdeel van standaard Git. Installeer hem volgens zijn documentatie en werk op een verse kloon, want de tool herschrijft de geschiedenis en weigert standaard te draaien in een kloon die al gebruikt is.

Een heel bestand uit alle commits verwijderen:

```bash danger
git clone https://git.example.nl/beheer/scripts.git scripts-schoon
cd scripts-schoon
git filter-repo --invert-paths --path config.local.ps1
```

Alleen een tekstwaarde vervangen, via een bestand met vervangregels:

```bash danger
git filter-repo --replace-text vervangingen.txt
```

In `vervangingen.txt` staat per regel een waarde die door `***VERWIJDERD***` moet worden vervangen. Bewaar dit bestand zelf niet in de repository, het bevat het geheim.

Een alternatief is de tool BFG Repo-Cleaner, met vergelijkbaar doel.

## Stap 4: publiceren en samenwerken

Na het herschrijven zijn alle commit-hashes veranderd. Een force-push is nodig en het team moet opnieuw klonen of de eigen kloon zorgvuldig resetten.

```bash danger
git push --force --all
git push --force --tags
```

> [!WAARSCHUWING] Forks, lokale klonen, caches en pull requests kunnen het geheim nog bevatten. Bij een gehoste dienst kan het nodig zijn om de aanbieder te vragen oude objecten te verwijderen. Daarom blijft rouleren de echte oplossing.

## Stap 5: herhaling voorkomen

- Zet een secret-scan of pre-commit-hook in. Zie het artikel over geheimen buiten scripts.
- Zet gevoelige bestandsnamen in `.gitignore`.
- Voer een korte evaluatie uit: waarom kon dit gebeuren?

## Veelvoorkomende fouten

- Alleen een nieuwe commit maken die het geheim verwijdert, en denken dat het weg is.
- De geschiedenis opschonen zonder te roteren.
- Op de werkkopie van een collega draaien en daar de oude geschiedenis terugpushen.

## Controle achteraf

Zoek in de opgeschoonde kloon naar het oude geheim, bijvoorbeeld met `git log -S"deel-van-het-geheim" --all`. Dit zou niets meer moeten opleveren. Controleer ook dat het oude geheim bij de bron niet meer werkt.

---
id: git-bisect-regressie-zoeken
title: Git bisect: de commit vinden die een script kapot maakte
category: automatisering
subcategory: Git en versiebeheer
description: Met git bisect door binair zoeken de commit vinden waarmee een fout is ontstaan, handmatig of geautomatiseerd met git bisect run en een testscript met de juiste exitcodes.
kind: procedure
platform: Windows, Linux, macOS
difficulty: gevorderd
tech: [Git, Bash]
tags: [git, bisect, git bisect run, regressie, binair zoeken, commit zoeken, fout gevonden, good, bad, skip, exitcode 125, debuggen, wanneer is dit stuk gegaan, regression, binary search]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-reflog-verloren-commits-herstellen, exitcodes-foutafhandeling, bash-shellcheck-testen-kwaliteit]
rights: Geen
status: official
source: Git documentatie - git-bisect | https://git-scm.com/docs/git-bisect | official | niet live gecontroleerd
---
## Doel

Een script werkte vorige maand en nu niet meer, en er zijn 80 commits tussen. `git bisect` halveert telkens het bereik: na ongeveer zeven stappen heb je de schuldige commit, in plaats van 80 te controleren.

## Wanneer gebruik je dit?

- Je weet een commit of tag waar het nog goed ging (`good`) en een waar het fout gaat (`bad`).
- Je kunt de fout reproduceren, handmatig of met een commando dat een exitcode geeft.

## Handmatig

Werk in een schone werkmap (commit of stash eerst).

```bash change
git bisect start
git bisect bad
git bisect good v1.4.0
```

Git checkt een commit in het midden uit. Test je script en meld het resultaat:

```bash change
git bisect good
git bisect bad
```

Herhaal tot Git meldt welke commit "the first bad commit" is. Sluit daarna af:

```bash change
git bisect reset
```

`git bisect reset` brengt je terug naar de branch waar je begon. Vergeet dit niet, anders blijf je op een losse commit staan.

## Geautomatiseerd met een testscript

Met `git bisect run` voert Git je opdracht bij elke stap uit en leest de exitcode. Een testscript `test-backup.sh`:

```bash safe
#!/usr/bin/env bash
bash -n ./backup.sh || exit 1
./backup.sh --dry-run >/dev/null 2>&1
```

De betekenis van de exitcode:

| Exitcode | Betekenis |
| --- | --- |
| 0 | commit is goed |
| 1 tot en met 127, behalve 125 | commit is slecht |
| 125 | commit niet te testen, overslaan |
| 128 en hoger | bisect stopt |

Draaien:

```bash change
git bisect start HEAD v1.4.0
git bisect run ./test-backup.sh
git bisect reset
```

Een testscript dat in de repository staat, kan bij het uitchecken van oudere commits verdwijnen of veranderen. Houd het buiten de repository of kopieer het eerst naar een vaste plek.

## Voorbeeld van het resultaat

```text output
<hash> is the first bad commit
commit <hash>
Author: ...
    backup: rotatie uitgebreid met parameter -Days
```

Gebruik `git show <hash>` om precies te zien wat er veranderde.

## Veelvoorkomende fouten

- Een foutieve `good`-commit opgeven: de uitkomst wijst dan een verkeerde commit aan. Controleer de beginpunten eerst.
- Een onbetrouwbare test (fout soms wel, soms niet): bisect geeft dan willekeurige uitkomsten.
- Vergeten `git bisect reset` te doen.
- Een commit die niet bouwt of draait als `bad` markeren in plaats van met `git bisect skip` of exitcode 125 over te slaan.

## Controle achteraf

Voer de bevinding terug naar de feitelijke fix: draai de test op de commit net voor en op de schuldige commit, en bevestig dat hij daar van goed naar slecht gaat.

---
id: github-issues-pull-requests-werkwijze-gh-cli
title: GitHub-werkwijze voor beheerders: issues, pull requests en de gh-opdrachtregel
category: automatisering
subcategory: Git en versiebeheer
description: Een werkende issue- en pull-requestcyclus voor beheerscripts op GitHub, met templates, koppelwoorden als Fixes, reviewafspraken en de GitHub CLI gh.
kind: procedure
platform: Windows, Linux, macOS
difficulty: beginner
tech: [GitHub, Git, gh]
tags: [github, issues, pull request, pr, gh cli, gh issue, gh pr, review, template, fixes, closes, branch protection, code review, issue template, pull request template, samenwerken, github workflow]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-branching-merge-pull-request-workflow, ci-cd-github-actions-basis, script-code-review-checklist-template]
rights: Schrijfrechten op de repository
status: practice
source: GitHub Docs | https://docs.github.com/en | official | niet live gecontroleerd
source: GitHub CLI manual | https://cli.github.com/manual/ | official | niet live gecontroleerd
---
## Doel

Een issue beschrijft wat er moet gebeuren, een pull request (PR) stelt de wijziging voor en laat anderen die beoordelen voordat hij in de hoofdbranch komt. Samen vormen ze de vastlegging van waarom een script is veranderd.

## Wanneer gebruik je dit?

- Je beheert scripts of configuratie met een team en wilt dat wijzigingen worden nagekeken.
- Je wilt een wijziging terug kunnen herleiden naar een verzoek of storing.

## De cyclus

1. Maak een issue: wat is het probleem of de wens, wat is het gewenste resultaat.
2. Maak een branch, bijvoorbeeld `fix/backup-rotatie-12`.
3. Commit in kleine stappen en push.
4. Open een PR die het issue noemt.
5. Laat een tweede persoon reviewen aan de hand van een checklist.
6. Merge na groene controles en verwijder de branch.

## Opdrachtregel met gh

Eerst inloggen via de interactieve flow; geef nooit een token in een script of chat.

```bash change
gh auth login
```

Een issue maken en bekijken:

```bash change
gh issue create --title "Back-uprotatie verwijdert te veel" --body "Zie log van 2026-12-01. Verwacht: 14 dagen bewaren."
```

```bash safe
gh issue list
gh issue view 12
```

Een PR openen vanuit je branch:

```bash change
git push -u origin fix/backup-rotatie-12
gh pr create --base main --title "Rotatie: alleen eigen naampatroon" --body "Fixes #12"
```

Status en controles bekijken:

```bash safe
gh pr status
gh pr checks
```

Mergen, nadat de review is afgerond:

```bash change
gh pr merge --squash --delete-branch
```

`Fixes #12` in de beschrijving sluit het issue automatisch zodra de PR in de standaardbranch wordt gemerged. Ook `Closes` en `Resolves` werken.

## Templates

Een bestand `.github/pull_request_template.md` vult elke nieuwe PR vooraf in. Een bruikbare inhoud:

```text
## Wat verandert er
## Waarom
## Hoe is het getest (dry-run, testmachine)
## Risico en terugdraaien
## Checklist
- [ ] Geen geheimen in de wijziging
- [ ] Documentatie en changelog bijgewerkt
```

Voor issues kun je formulieren of templates in de map `.github/ISSUE_TEMPLATE/` zetten.

## Afspraken die helpen

- Een PR is klein genoeg om in een kwartier te reviewen.
- Niemand merget zijn eigen PR zonder review, afgedwongen met branch protection op `main` (instelling in de repository; beheerrechten nodig).
- Reviewer en auteur gebruiken dezelfde checklist.

## Veelvoorkomende fouten

- Een PR zonder beschrijving of testbewijs.
- Direct op `main` pushen, waardoor review wordt omzeild.
- Een groot PR met meerdere onderwerpen.
- Een token in de beschrijving of in een commit plakken.

## Controle achteraf

Het issue is gesloten door de PR, de branch is verwijderd, en de PR bevat een testvermelding en een reviewer.

---
id: ansible-adhoc-commando-inventory-modules
title: Ansible ad-hoc commando's: ping, facts, kopieren en services met een inventory
category: automatisering
subcategory: Ansible
description: Snel en veilig losse taken op meerdere servers uitvoeren met ansible ad-hoc: inventory in INI-vorm, ping, setup, command, copy, service en apt, met check-modus en limit.
kind: command
platform: Linux (controle-node), Linux/Windows (doelhosts)
difficulty: gemiddeld
tech: [Ansible, SSH]
tags: [ansible, ad-hoc, adhoc, ansible ping, inventory, setup, facts, command, shell, copy, service, apt, become, limit, check, ansible-inventory, ini, hosts, modules, losse taak, one-off]
wp: [B1-K1-W3, B1-K2-W2]
related: [ansible-concept-playbook, ansible-inventory-variabelen-conflicten, ansible-check-diff-wijzigingen-valideren, ansible-handlers-notify-herstart-alleen-bij-wijziging]
rights: SSH-toegang tot de doelhosts; sudo-rechten voor become
status: official
source: Ansible documentatie - Introduction to ad hoc commands | https://docs.ansible.com/ansible/latest/command_guide/intro_adhoc.html | official | niet live gecontroleerd
source: Ansible documentatie | https://docs.ansible.com/ | official | niet live gecontroleerd
---
## Doel

Een ad-hoc commando voert een enkele module uit op een of meer hosts, zonder dat je een playbook schrijft. Handig voor een snelle controle of eenmalige actie. Voor alles wat herhaald of vastgelegd moet worden gebruik je een playbook.

## Wanneer gebruik je dit?

- Controleren of alle servers bereikbaar zijn.
- Snel een feit ophalen, zoals de OS-versie of vrije schijfruimte.
- Een service op een groep hosts herstarten.

## Inventory

Een eenvoudige inventory in INI-vorm, `inventory.ini`:

```ini
[webservers]
web01.example.nl
web02.example.nl

[databases]
db01.example.nl ansible_user=beheer

[productie:children]
webservers
databases
```

Bekijken hoe Ansible de inventory leest (alleen lezen):

```bash safe
ansible-inventory -i inventory.ini --graph
ansible-inventory -i inventory.ini --list
```

## Alleen lezen: bereikbaarheid en feiten

`ping` is de Ansible-module `ping` en test SSH en Python op de doelhost; het is geen ICMP-ping.

```bash safe
ansible all -i inventory.ini -m ping
ansible webservers -i inventory.ini -m setup -a "filter=ansible_distribution*"
ansible webservers -i inventory.ini -m command -a "uptime"
```

Voorbeelduitvoer (ingekort):

```text output
web01.example.nl | SUCCESS => {
    "changed": false,
    "ping": "pong"
}
```

## Wijzigen

Wijzigende modules gebruiken `--become` (sudo) en vragen vaak `-K` om het sudo-wachtwoord:

```bash change
ansible webservers -i inventory.ini -b -K -m ansible.builtin.apt -a "name=nginx state=present update_cache=yes"
ansible webservers -i inventory.ini -b -m ansible.builtin.service -a "name=nginx state=restarted"
ansible webservers -i inventory.ini -m ansible.builtin.copy -a "src=./motd dest=/etc/motd mode=0644" -b
```

## Voorzichtig werken

- Test eerst op een host: `--limit web01.example.nl`.
- Gebruik `--check` voor een proefrun; niet elke module ondersteunt dat volledig.
- Gebruik `--diff` bij `copy` om het verschil te zien.

```bash safe
ansible webservers -i inventory.ini -b -m ansible.builtin.copy -a "src=./motd dest=/etc/motd" --check --diff --limit web01.example.nl
```

> [!WAARSCHUWING] `command` en `shell` zijn niet idempotent. Ze voeren altijd uit en melden altijd `changed`. Gebruik waar mogelijk een echte module, zoals `service`, `apt` of `copy`.

## Parameters

| Optie | Betekenis |
| --- | --- |
| `-i` | inventorybestand of map |
| `-m` | modulenaam |
| `-a` | argumenten van de module |
| `-b` | become, rechten verhogen |
| `-K` | vraag het become-wachtwoord |
| `-u` | SSH-gebruiker |
| `--limit` | beperk tot hosts of groep |
| `--check` | proefrun |
| `--diff` | toon verschillen |

## Veelvoorkomende fouten

- `UNREACHABLE`: SSH-sleutel, gebruiker of firewall klopt niet; test eerst met gewone `ssh`.
- Python ontbreekt op de doelhost: de meeste modules hebben Python nodig.
- Een wijzigend commando zonder `--limit` meteen op alle productiehosts.
- `command` met pijpen of redirects: daar is `shell` voor nodig, maar vermijd het.

## Controle achteraf

Draai het commando met een lezende module (`setup`, `command` met `systemctl is-active nginx`) en controleer op alle hosts dezelfde uitkomst.

---
id: ansible-handlers-notify-herstart-alleen-bij-wijziging
title: Ansible handlers en notify: een service alleen herstarten als de configuratie veranderde
category: automatisering
subcategory: Ansible
description: Met notify en handlers in een Ansible-playbook een service pas herladen wanneer een bestand echt wijzigt, inclusief validatie vooraf, flush_handlers en het gedrag bij een fout.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Ansible, YAML, nginx]
tags: [ansible, handlers, notify, flush_handlers, force_handlers, template, validate, nginx, idempotent, changed, service reload, herstart alleen bij wijziging, playbook, listen, restart service, configuratie uitrollen]
wp: [B1-K1-W3, B1-K2-W2]
related: [ansible-concept-playbook, ansible-roles-templates-jinja2, ansible-check-diff-wijzigingen-valideren, ansible-adhoc-commando-inventory-modules]
rights: SSH en sudo op de doelhosts
status: official
source: Ansible documentatie - Handlers | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_handlers.html | official | niet live gecontroleerd
source: Ansible documentatie - template module | https://docs.ansible.com/ansible/latest/collections/ansible/builtin/template_module.html | official | niet live gecontroleerd
---
## Doel

Een webserver na elke playbook-run herstarten veroorzaakt onnodige onderbrekingen. Met een handler herstart of herlaad je de service alleen als een taak daadwerkelijk iets heeft gewijzigd.

## Wanneer gebruik je dit?

- Een configuratiebestand wordt uitgerold en de service moet de wijziging oppakken.
- Je playbook wordt regelmatig herhaald en mag bij ongewijzigde situatie niets doen.

## Hoe het werkt

- Een taak met `notify: naam` meldt de handler alleen als de taak de status `changed` heeft.
- Handlers draaien aan het einde van het play, en per handler maximaal een keer, ook als meerdere taken hem aanroepen.
- Faalt een taak, dan draaien de nog openstaande handlers standaard niet. `--force-handlers` of `force_handlers: true` verandert dat.

## Voorbeeld

Bestand `nginx.yml`:

```yaml
- name: Nginx-configuratie uitrollen
  hosts: webservers
  become: true
  tasks:
    - name: Pakket aanwezig
      ansible.builtin.apt:
        name: nginx
        state: present

    - name: Sitebestand uitrollen
      ansible.builtin.template:
        src: templates/site.conf.j2
        dest: /etc/nginx/conf.d/site.conf
        owner: root
        group: root
        mode: "0644"
      notify: Nginx herladen

    - name: Service actief en bij opstarten aan
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true

  handlers:
    - name: Nginx herladen
      ansible.builtin.service:
        name: nginx
        state: reloaded
```

Tip: de `template`-module kent een optie `validate`, die een nieuw bestand met een commando controleert voordat het op zijn plek komt. Gebruik die als je een commando hebt dat het losse bestand kan testen. Voor nginx hangt dat af van of het sjabloon een volledige configuratie is; test dit op een testhost.

## Draaien

Altijd eerst een proefrun:

```bash safe
ansible-playbook -i inventory.ini nginx.yml --check --diff
```

Dan uitrollen:

```bash change
ansible-playbook -i inventory.ini nginx.yml
```

Bij de tweede run zonder wijziging toont het overzicht `changed=0` en draait de handler niet.

```text output
PLAY RECAP
web01.example.nl : ok=4  changed=0  unreachable=0  failed=0  skipped=0
```

## Handler direct uitvoeren

Heb je de service nodig voordat het play eindigt, dan dwing je de handlers af op een bepaald punt:

```yaml
    - name: Handlers nu uitvoeren
      ansible.builtin.meta: flush_handlers
```

## Herladen of herstarten

| Optie | Gevolg |
| --- | --- |
| `reloaded` | configuratie opnieuw lezen, verbindingen blijven meestal bestaan |
| `restarted` | proces stoppen en starten, korte onderbreking |

Kies `reloaded` als de service dat ondersteunt.

## Veelvoorkomende fouten

- De naam in `notify` wijkt af van de handlernaam: de handler draait dan niet. Hoofdletters tellen mee.
- Een taak met `command` meldt altijd `changed` en roept de handler dus elke keer aan. Zie het artikel over idempotent maken.
- Verwachten dat de handler direct na de taak draait.
- Een foute configuratie uitrollen zonder validatie waardoor de service niet meer start.

## Controle achteraf

Controleer de service (`systemctl is-active nginx`) en draai het playbook nogmaals: het moet `changed=0` geven.

---
id: ansible-command-shell-idempotent-changed-when-creates
title: Ansible command en shell idempotent maken: changed_when, failed_when, creates en removes
category: automatisering
subcategory: Ansible
description: Hoe je taken met ansible.builtin.command of shell herhaalbaar maakt met creates, removes, changed_when en failed_when, zodat de PLAY RECAP de werkelijkheid toont.
kind: reference
platform: Linux, Windows
difficulty: gemiddeld
tech: [Ansible, YAML]
tags: [ansible, idempotent, idempotentie, command, shell, changed_when, failed_when, creates, removes, register, stdout, rc, check mode, playbook, changed altijd, melding klopt niet, ansible.builtin.command]
wp: [B1-K1-W3, B1-K2-W2]
related: [ansible-concept-playbook, ansible-check-diff-wijzigingen-valideren, idempotentie-voorbeelden-voor-en-na-scripts, ansible-handlers-notify-herstart-alleen-bij-wijziging]
rights: Afhankelijk van de uitgevoerde taak
status: official
source: Ansible documentatie - command module | https://docs.ansible.com/ansible/latest/collections/ansible/builtin/command_module.html | official | niet live gecontroleerd
source: Ansible documentatie - Error handling | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_error_handling.html | official | niet live gecontroleerd
---
## Doel

De modules `command` en `shell` hebben geen idee wat jouw opdracht doet. Ze melden elke keer `changed`. Dat maakt de samenvatting waardeloos en roept handlers onnodig aan. Met een paar opties vertel je Ansible wanneer iets echt is veranderd.

## Wanneer gebruik je dit?

- Er is geen geschikte module en je moet een commando draaien.
- Een playbook meldt bij elke run `changed` terwijl er niets verandert.

## Voorkeur: een echte module

Gebruik `ansible.builtin.apt`, `file`, `copy`, `user`, `service` en dergelijke waar ze bestaan. Die zijn idempotent en ondersteunen `--check`. Pas bij ontbreken terugvallen op `command`.

## creates en removes

Met `creates` slaat Ansible de taak over als het bestand al bestaat. `removes` voert alleen uit als het bestand bestaat.

```yaml
- name: Databaseschema initialiseren (eenmalig)
  ansible.builtin.command:
    cmd: /opt/app/bin/init-schema
    creates: /var/lib/app/.schema-klaar

- name: Tijdelijke exportmap opruimen
  ansible.builtin.command:
    cmd: /opt/app/bin/cleanup-export
    removes: /var/lib/app/export.lock
```

## changed_when

Een taak die alleen leest, hoort nooit `changed` te melden:

```yaml
- name: Versie opvragen
  ansible.builtin.command: /opt/app/bin/app --version
  register: app_versie
  changed_when: false
```

Een taak die soms wijzigt, laat je het uit de uitvoer afleiden:

```yaml
- name: Synchroniseren
  ansible.builtin.command: /opt/app/bin/sync
  register: sync
  changed_when: "'0 bestanden bijgewerkt' not in sync.stdout"
```

De tekst moet overeenkomen met wat jouw programma echt afdrukt. Controleer dat eerst met een handmatige run.

## failed_when

Sommige programma's geven een exitcode die niet "fout" betekent. Dan stuur je de beoordeling zelf:

```yaml
- name: Zoek naar het proces
  ansible.builtin.command: pgrep -x appd
  register: appd
  failed_when: appd.rc not in [0, 1]
  changed_when: false
```

Hier is exitcode 1 van `pgrep` ("geen proces") geen fout, maar elke andere uitkomst wel.

## command of shell

`command` voert het programma direct uit, zonder shell. Pijpen, redirects en variabelen vereisen `shell`. `shell` is gevoeliger voor injectie als je er variabelen in zet. Gebruik daarom `command` als het kan.

> [!WAARSCHUWING] Zet nooit onbetrouwbare waarden zomaar in een `shell`-opdracht. Gebruik het filter `quote` of werk met `command` en een lijst met argumenten.

## Controle van het resultaat

```bash safe
ansible-playbook -i inventory.ini site.yml --check --diff
ansible-playbook -i inventory.ini site.yml
ansible-playbook -i inventory.ini site.yml
```

De tweede echte run hoort `changed=0` te tonen. Zo niet, dan is nog een taak niet idempotent.

## Veelvoorkomende fouten

- `creates` wijst naar een bestand dat de opdracht zelf nooit aanmaakt.
- `changed_when` baseren op uitvoer die per taal of versie verschilt.
- `ignore_errors: true` gebruiken in plaats van de oorzaak te beoordelen met `failed_when`.
- Een taak die niet in `--check` loopt (command wordt dan overgeslagen) zonder dat je dat weet.

## Controle achteraf

Twee runs achter elkaar: de eerste mag `changed` melden, de tweede niet.

---
id: dockerfile-recepten-voor-beheerders
title: Dockerfile-recepten voor beheerders: een beheerscript-image klein, herhaalbaar en niet als root
category: automatisering
subcategory: Docker en containers
description: Een Dockerfile opbouwen voor een beheerscript of tool met laagvolgorde voor cache, een vaste basisversie, multi-stage build, niet-root gebruiker, HEALTHCHECK en .dockerignore.
kind: template
platform: Linux, Windows (Docker Desktop)
difficulty: gemiddeld
tech: [Docker, Dockerfile, Python]
tags: [docker, dockerfile, image, build, multi-stage, user, non-root, healthcheck, dockerignore, cache, layer, apt-get, no-install-recommends, entrypoint, cmd, pip, beheerscript, containerimage, docker build, kleine image]
wp: [B1-K1-W3, B1-K2-W2]
related: [docker-basis-run-ps-logs, docker-compose-applicatiestack, linux-containers-docker-security-hardening, docker-compose-healthcheck-startvolgorde]
rights: Toegang tot de Docker-daemon (docker-groep of Docker Desktop)
status: official
source: Docker Docs - Dockerfile reference | https://docs.docker.com/reference/dockerfile/ | official | niet live gecontroleerd
source: Docker Docs - Building best practices | https://docs.docker.com/build/building/best-practices/ | official | niet live gecontroleerd
---
## Doel

Een Docker-image verpakt een script met zijn omgeving, zodat het overal hetzelfde draait. Een goed opgebouwde Dockerfile bouwt snel (cache), is klein en draait niet met meer rechten dan nodig.

## Wanneer gebruik je dit?

- Je beheerscript heeft specifieke Python-pakketten nodig en je wilt geen installatie op elke server.
- Je wilt een script in een CI-pijplijn of als geplande container draaien.

## Voorbeeldproject

```text
rapport/
  Dockerfile
  .dockerignore
  requirements.txt
  rapport.py
```

## Dockerfile met multi-stage build

```dockerfile
# Fase 1: afhankelijkheden bouwen
FROM python:3.12-slim AS build
WORKDIR /src
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt

# Fase 2: kleine eindimage
FROM python:3.12-slim
RUN useradd --create-home --uid 10001 beheer
WORKDIR /app
COPY --from=build /wheels /wheels
COPY requirements.txt .
RUN pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.txt \
    && rm -rf /wheels
COPY rapport.py .
USER beheer
ENTRYPOINT ["python", "rapport.py"]
CMD ["--help"]
```

Waarom deze keuzes:

| Keuze | Reden |
| --- | --- |
| Vaste basisversie (`python:3.12-slim`) | herhaalbare builds, minder verrassingen |
| `requirements.txt` vóór de code kopieren | de dure installatielaag blijft in de cache zolang de afhankelijkheden gelijk zijn |
| Multi-stage | buildgereedschap komt niet in de eindimage |
| `USER beheer` | het proces draait niet als root |
| `ENTRYPOINT` en `CMD` in exec-vorm (lijst) | signalen bereiken het proces direct |

Gebruik je pakketten uit apt, combineer dan bijwerken en installeren in een laag en ruim de lijsten op:

```dockerfile
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
```

## .dockerignore

Zonder dit bestand gaat alles mee naar de buildcontext, inclusief geheimen en `.git`.

```text
.git
.env
*.log
__pycache__/
```

## HEALTHCHECK voor een langlopende dienst

Voor een container die blijft draaien, geef je een gezondheidscontrole mee. Een kortlopend script heeft die niet nodig.

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')"
```

## Bouwen en draaien

```bash change
docker build -t beheer-rapport:1.0 .
```

```bash safe
docker image ls beheer-rapport
docker history beheer-rapport:1.0
docker run --rm beheer-rapport:1.0 --help
```

Voor een script dat bestanden naar de host schrijft, koppel je een map. Wees terughoudend met schrijfrechten:

```bash change
docker run --rm -v "$PWD/uitvoer:/app/uitvoer" beheer-rapport:1.0 --uit /app/uitvoer
```

## Geheimen

Zet geen wachtwoord of token in `ENV`, `ARG` of een `COPY` van een bestand in het image. Ze blijven zichtbaar in de lagen. Geef geheimen bij het starten mee (omgevingsvariabele, secret of gemounte bestand).

## Veelvoorkomende fouten

- `latest` als basisimage gebruiken, waardoor een build morgen anders is dan vandaag.
- `COPY . .` vóór de installatiestap, waardoor elke wijziging de cache ongeldig maakt.
- Draaien als root omdat `USER` ontbreekt.
- Een geheim in een eerdere laag zetten en in een latere laag verwijderen: de laag bestaat nog.

## Controle achteraf

Controleer de grootte (`docker image ls`), dat de gebruiker niet root is (`docker run --rm --entrypoint id beheer-rapport:1.0`) en dat een tweede build zonder wijziging uit de cache komt.

---
id: docker-compose-healthcheck-startvolgorde
title: Docker Compose: startvolgorde met healthcheck en depends_on service_healthy
category: automatisering
subcategory: Docker en containers
description: Zorgen dat een applicatiecontainer pas start als de database echt klaar is, met een healthcheck en depends_on met condition service_healthy in een compose-bestand, inclusief variabelen en validatie.
kind: template
platform: Linux, Windows (Docker Desktop)
difficulty: gemiddeld
tech: [Docker, Docker Compose, PostgreSQL]
tags: [docker compose, compose, healthcheck, depends_on, service_healthy, startvolgorde, start order, database niet klaar, pg_isready, restart, env_file, compose config, volumes, wachten op database, container volgorde]
wp: [B1-K1-W3, B1-K2-W2]
related: [docker-compose-applicatiestack, linux-docker-healthcheck-status, linux-docker-compose-volumes-networks, dockerfile-recepten-voor-beheerders]
rights: Toegang tot de Docker-daemon
status: official
source: Docker Docs - Compose file reference (services) | https://docs.docker.com/reference/compose-file/services/ | official | niet live gecontroleerd
source: Docker Docs - Use Compose | https://docs.docker.com/compose/ | official | niet live gecontroleerd
---
## Doel

`depends_on` zonder voorwaarde wacht alleen tot de container gestart is, niet tot de dienst erin klaar is. Een app die direct verbinding maakt met een database die nog opstart, faalt dan. Met een healthcheck en `condition: service_healthy` wacht Compose tot de database echt reageert.

## Wanneer gebruik je dit?

- De applicatie crasht bij het opstarten met "connection refused" naar de database.
- Je wilt een voorspelbare startvolgorde in een Compose-stack.

## Voorbeeld

Bestand `compose.yaml`:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: appdb
    volumes:
      - dbdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d appdb"]
      interval: 5s
      timeout: 3s
      retries: 10
      start_period: 10s
    restart: unless-stopped

  app:
    image: beheer-rapport:1.0
    depends_on:
      db:
        condition: service_healthy
    environment:
      DB_HOST: db
      DB_PASSWORD: ${DB_PASSWORD}
    restart: unless-stopped

volumes:
  dbdata:
```

Het wachtwoord staat niet in het bestand. Compose leest `${DB_PASSWORD}` uit de omgeving of uit een bestand `.env` naast `compose.yaml`. Zet `.env` in `.gitignore` en beperk de rechten op het bestand.

## Parameters van de healthcheck

| Veld | Betekenis |
| --- | --- |
| `test` | commando dat 0 teruggeeft als de dienst gezond is |
| `interval` | tijd tussen de controles |
| `timeout` | maximale duur van een controle |
| `retries` | aantal mislukkingen voordat de status `unhealthy` is |
| `start_period` | opstarttijd waarin mislukkingen nog niet meetellen |

## Valideren en starten

```bash safe
docker compose config
```

Dit toont de samengestelde configuratie met ingevulde variabelen, en meldt syntaxfouten. Let op: de uitvoer bevat dan ook het wachtwoord. Plak hem niet in een ticket.

```bash change
docker compose up -d
```

```bash safe
docker compose ps
docker inspect --format '{{.State.Health.Status}}' $(docker compose ps -q db)
docker compose logs --tail 50 app
```

## Stoppen

```bash change
docker compose down
```

```bash danger
docker compose down --volumes
```

Met `--volumes` verwijder je ook de benoemde volumes, dus de databasegegevens.

## Veelvoorkomende fouten

- `depends_on` zonder `condition` en dan verwachten dat de database klaar is.
- Een healthcheck-commando dat in het image niet bestaat (`curl` ontbreekt in veel kleine images).
- Een te korte `start_period` of `retries` bij een trage eerste initialisatie.
- Het wachtwoord rechtstreeks in `compose.yaml` zetten en meecommitten.
- `down --volumes` per ongeluk uitvoeren.

## Controle achteraf

`docker compose ps` toont `db` als `healthy` en `app` als draaiend, en de logging van `app` bevat geen verbindingsfouten.

---
id: cloud-init-cloud-config-schrijven-valideren-diagnose
title: cloud-init cloud-config: user-data schrijven, valideren en diagnosticeren
category: automatisering
subcategory: Cloud en provisioning
description: Een cloud-init user-data bestand in cloud-config-formaat schrijven voor gebruikers, pakketten en bestanden, valideren met cloud-init schema, en na de eerste boot de logs en status lezen.
kind: template
platform: Linux (Ubuntu, Debian en andere cloud-init-images)
difficulty: gemiddeld
tech: [cloud-init, YAML, Linux]
tags: [cloud-init, cloud-config, user-data, runcmd, write_files, packages, users, ssh_authorized_keys, cloud-init status, cloud-init schema, cloud-init clean, provisioning, eerste boot, first boot, template, vm template, cloud-init-output.log, automatische installatie]
wp: [B1-K1-W3, B1-K2-W2]
related: [vm-template-sysprep-cloud-init, json-yaml-xml-basis-validatie, yaml-valkuilen-inspringing-quotes-types]
rights: Beheerrechten op de VM; toegang tot het opgeven van user-data bij het aanmaken
status: official
source: cloud-init documentatie | https://cloudinit.readthedocs.io/en/latest/ | official | niet live gecontroleerd
source: cloud-init - Cloud config examples | https://cloudinit.readthedocs.io/en/latest/reference/examples.html | official | niet live gecontroleerd
---
## Doel

cloud-init configureert een VM bij de eerste start op basis van user-data die je bij het aanmaken meegeeft. In het formaat `cloud-config` (YAML) beschrijf je gebruikers, pakketten, bestanden en eenmalige commando's. Dit artikel gaat over het schrijven, controleren en nakijken.

## Wanneer gebruik je dit?

- Je maakt VM's uit een cloud-image of een template en wilt ze automatisch inrichten.
- Je wilt weten waarom een cloud-config niet is toegepast.

## Voorbeeld user-data

De eerste regel moet exact `#cloud-config` zijn.

```yaml
#cloud-config
hostname: srv-app01
timezone: Europe/Amsterdam
package_update: true
packages:
  - nginx
  - fail2ban
users:
  - name: beheer
    groups: sudo
    shell: /bin/bash
    sudo: ALL=(ALL) NOPASSWD:ALL
    lock_passwd: true
    ssh_authorized_keys:
      - ssh-ed25519 AAAA...voorbeeld beheer@example.nl
write_files:
  - path: /etc/motd
    permissions: "0644"
    content: |
      Beheerd systeem. Wijzigingen via de configuratiebeheerrepository.
runcmd:
  - systemctl enable --now nginx
```

Het sleutelmateriaal in het voorbeeld is een plaatshouder. Zet nooit een wachtwoord of privésleutel in user-data: user-data is op veel platformen achteraf uit te lezen via de metadata-service.

> [!WAARSCHUWING] `sudo: ALL=(ALL) NOPASSWD:ALL` is voor tests handig, maar in productie een bewuste afweging. Beperk dit waar mogelijk.

## Valideren voor gebruik

Op een machine met cloud-init kun je het bestand tegen het schema controleren:

```bash safe
cloud-init schema --config-file user-data.yaml
```

Een geldig bestand levert een melding dat de configuratie geldig is. Een fout toont welk sleutel niet klopt. Dit controleert de structuur, niet of een pakketnaam bestaat.

Controleer ook eerst de YAML zelf, bijvoorbeeld met een YAML-parser, zodat inspringing en quotes kloppen.

## Na de eerste boot

```bash safe
cloud-init status --long
cloud-init status --wait
sudo less /var/log/cloud-init-output.log
sudo less /var/log/cloud-init.log
```

`status --wait` blokkeert tot cloud-init klaar is, handig in scripts. `cloud-init-output.log` bevat de uitvoer van `runcmd` en pakketinstallaties; `cloud-init.log` de interne stappen.

Een status `done` betekent dat cloud-init klaar is, `error` of `degraded` dat een module faalde.

## Opnieuw testen op dezelfde VM

cloud-init draait de meeste onderdelen alleen bij de eerste boot van een instance. Wil je op een testmachine opnieuw beginnen:

```bash danger
sudo cloud-init clean --logs
```

Dit wist de cloud-init-status en logs zodat het bij de volgende boot opnieuw loopt. Doe dit nooit op een productieserver of een machine waar je de configuratie niet kunt herhalen: de acties van `runcmd` worden dan opnieuw uitgevoerd.

## Veelvoorkomende fouten

- De eerste regel is `# cloud-config` of staat niet op regel 1: dan wordt het niet als cloud-config gezien.
- YAML met tabs of verkeerde inspringing.
- Verwachten dat `runcmd` bij elke boot draait.
- Een pakket dat niet bestaat of een repository die niet bereikbaar is: de fout staat in `cloud-init-output.log`.
- Geheimen in user-data.

## Controle achteraf

Controleer dat `cloud-init status` `done` meldt, dat de gebruiker en pakketten bestaan, en dat de logs geen traceback bevatten.

---
id: yaml-valkuilen-inspringing-quotes-types
title: YAML-valkuilen: inspringing, quotes, booleans, getallen met voorloopnul en meerregelige tekst
category: automatisering
subcategory: Gegevensformaten en parsing
description: De veelgemaakte fouten in YAML voor Ansible, Compose en cloud-init: tabs, inspringing, onverwachte types zoals no en 0644, dubbele punten in waarden, meerregelige tekst en hoe je valideert.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [YAML, Python, PowerShell]
tags: [yaml, yml, inspringing, indentation, tabs, quotes, boolean, yes no on off, norway problem, octal, 0644, versienummer, float, anchors, multiline, block scalar, yamllint, safe_load, powershell-yaml, convertfrom-yaml, yaml fout, syntaxfout]
wp: [B1-K1-W3, B1-K2-W2]
related: [json-yaml-xml-basis-validatie, python-csv-json-yaml-configuratiebestanden, cloud-init-cloud-config-schrijven-valideren-diagnose, toml-basis-syntax-validatie-configuratie]
rights: Geen
status: practice
source: YAML specificatie | https://yaml.org/spec/ | official | niet live gecontroleerd
source: yamllint documentatie | https://yamllint.readthedocs.io/ | official | niet live gecontroleerd
---
## Doel

YAML is leesbaar, maar vergeeft weinig en raadt typen. Een waarde die er als tekst uitziet, kan als getal of boolean worden gelezen. Dit artikel somt de valkuilen op en laat zien hoe je ze vangt voordat een playbook of compose-bestand faalt.

## Wanneer gebruik je dit?

- Een Ansible-playbook, `compose.yaml` of cloud-config geeft een parseerfout.
- Een waarde komt anders aan dan je typte, bijvoorbeeld `false` in plaats van `NO`.

## Valkuilen op een rij

| Valkuil | Wat gebeurt er | Oplossing |
| --- | --- | --- |
| Tab als inspringing | Niet toegestaan, parseerfout | Alleen spaties, bijvoorbeeld twee per niveau |
| Inconsistente inspringing | Sleutel hoort bij het verkeerde niveau | Eén vaste inspringing per bestand |
| `yes`, `no`, `on`, `off` | In YAML 1.1 (o.a. PyYAML, Ansible) booleans | Zet tussen aanhalingstekens als je tekst bedoelt |
| `0644` | Kan als octaal getal worden gelezen | Schrijf `"0644"` voor een bestandsmodus als tekst |
| `1.10` | Wordt het getal `1.1` | Schrijf `"1.10"` |
| `tekst: waarde: extra` | Dubbele punt met spatie breekt de syntaxis | Zet de waarde in aanhalingstekens |
| `# ` in een waarde | Alles na ` #` is commentaar | Zet de waarde in aanhalingstekens |
| Waarde begint met `*`, `&`, `@`, `%` | Speciale betekenis in YAML | Zet de waarde in aanhalingstekens |
| Dubbele sleutel | Laatste wint of foutmelding, afhankelijk van de parser | Sleutel maar één keer gebruiken |

## Voorbeelden

Fout en goed, naast elkaar:

```yaml
# FOUT: no wordt false, 0644 kan een getal worden
land: no
mode: 0644
versie: 3.10

# GOED
land: "no"
mode: "0644"
versie: "3.10"
```

## Meerregelige tekst

Twee blokvormen met een verschillend gevolg:

```yaml
letterlijk: |
  regel een
  regel twee
gevouwen: >
  dit wordt
  een regel
```

`|` behoudt de regeleinden, `>` voegt regels samen tot een regel. Voor een script in `runcmd` of een `shell`-taak kies je meestal `|`.

## Herhaling met ankers

```yaml
standaard: &basis
  restart: unless-stopped
  logging:
    driver: json-file
web:
  <<: *basis
  image: nginx:1.27
```

Ankers (`&`) en verwijzingen (`*`) voorkomen kopieerwerk. De samenvoegsleutel `<<` hoort bij YAML 1.1; niet elke tool ondersteunt hem. Test dit met de tool die het bestand gaat lezen.

## Valideren

Controleer of het bestand parseert met Python (PyYAML moet geinstalleerd zijn):

```bash safe
python3 -c "import sys, yaml; yaml.safe_load(open(sys.argv[1]))" playbook.yml
```

Gebruik `safe_load`, niet `load`: `load` kan op onbetrouwbare bestanden code laten uitvoeren. Voor stijl en dubbele sleutels is `yamllint` bedoeld:

```bash safe
yamllint playbook.yml
```

In PowerShell is YAML niet standaard ingebouwd. De opdracht `ConvertFrom-Yaml` komt uit de externe module `powershell-yaml`; installeren van een module is een wijziging, toets eerst of je organisatie dat toestaat.

```powershell change
Install-Module powershell-yaml -Scope CurrentUser
```

```powershell safe
Get-Content .\config.yml -Raw | ConvertFrom-Yaml
```

## Veelvoorkomende fouten

- Een editor die tabs invoegt. Stel de editor in op spaties voor `.yml`.
- Een foutmelding op regel X terwijl de oorzaak eerder staat: een open aanhalingsteken of een verkeerde inspringing.
- Geheimen met speciale tekens zonder aanhalingstekens.
- Aannemen dat alle tools YAML 1.2 lezen.

## Controle achteraf

Laad het bestand met dezelfde parser als de tool die het gebruikt, print de waarden met hun type en controleer dat `"no"` een tekst is en `"0644"` een tekst.

---
id: toml-basis-syntax-validatie-configuratie
title: TOML-basis: syntaxis, vergelijking met YAML en JSON, en valideren met Python
category: automatisering
subcategory: Gegevensformaten en parsing
description: Het configuratieformaat TOML lezen en schrijven: tabellen, strings, arrays, datums, verschillen met YAML en JSON, en een bestand valideren of inlezen met tomllib in Python.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [TOML, Python]
tags: [toml, pyproject.toml, tomllib, configuratie, config, tabel, table, inline table, array, key value, comments, yaml vs toml, json vs toml, python 3.11, configuratiebestand, syntax]
wp: [B1-K1-W3]
related: [json-yaml-xml-basis-validatie, yaml-valkuilen-inspringing-quotes-types, python-configparser-omgevingsvariabelen-instellingen]
rights: Geen
status: official
source: TOML specificatie | https://toml.io/en/ | official | niet live gecontroleerd
source: Python documentatie - tomllib | https://docs.python.org/3/library/tomllib.html | official | niet live gecontroleerd
---
## Doel

TOML is een eenvoudig configuratieformaat met duidelijke typen en weinig verrassingen. Je komt het tegen in `pyproject.toml` en in veel tools. Dit artikel geeft de syntaxis en laat zien hoe je een bestand controleert.

## Wanneer gebruik je dit?

- Je leest of schrijft een `pyproject.toml` of een toolconfiguratie.
- Je kiest een formaat voor de instellingen van een eigen beheerscript.

## Syntaxis

```toml
# commentaar
titel = "Back-upscript"
actief = true
bewaar_dagen = 14
drempel = 0.85
start = 2026-12-02T08:30:00+01:00

[server]
naam = "srv-app01"
poorten = [80, 443]

[server.database]
host = "db01.example.nl"
timeout = 30

[[taken]]
naam = "dagelijks"
cron = "0 2 * * *"

[[taken]]
naam = "wekelijks"
cron = "0 3 * * 0"
```

| Onderdeel | Betekenis |
| --- | --- |
| `sleutel = waarde` | een instelling |
| `[server]` | een tabel (sectie) |
| `[server.database]` | een geneste tabel |
| `[[taken]]` | een lijst van tabellen: elke herhaling is een element |
| `"tekst"` | strings staan altijd tussen aanhalingstekens |
| `true` / `false` | booleans, altijd kleine letters |

## Vergelijking

| Eigenschap | TOML | YAML | JSON |
| --- | --- | --- | --- |
| Commentaar | ja (`#`) | ja (`#`) | nee |
| Inspringing betekenisvol | nee | ja | nee |
| Strings zonder quotes | nee | ja (en dat geeft typefouten) | nee |
| Datums als eigen type | ja | afhankelijk van parser | nee |
| Diep geneste data | onhandig | prettig | goed |

TOML past bij platte tot matig geneste configuratie. Voor diepe structuren zoals een compose-bestand is YAML gebruikelijker.

## Valideren en inlezen met Python

Vanaf Python 3.11 zit `tomllib` in de standaardbibliotheek. Het bestand moet in binaire modus worden geopend.

```python safe
import tomllib

with open("config.toml", "rb") as f:
    cfg = tomllib.load(f)

print(cfg["server"]["naam"], cfg["server"]["poorten"])
```

`tomllib` kan alleen lezen. Voor schrijven is een aparte bibliotheek nodig. Een syntaxfout geeft een `tomllib.TOMLDecodeError` met een regelnummer, dus het inlezen is meteen een validatie.

```bash safe
python3 -c "import tomllib,sys; tomllib.load(open(sys.argv[1],'rb')); print('geldig')" config.toml
```

## Veelvoorkomende fouten

- Een string zonder aanhalingstekens: `naam = srv-app01` is ongeldig.
- Dezelfde sleutel of tabel twee keer definiëren.
- Het bestand in tekstmodus openen met `tomllib` (er is een binaire stream nodig).
- Python ouder dan 3.11 gebruiken zonder externe bibliotheek.

## Controle achteraf

Lees het bestand in, print de waarden met hun type en controleer dat getallen getallen zijn (`14`, niet `"14"`) en booleans booleans.

---
id: yq-yaml-verwerken-twee-tools-bash-powershell
title: yq: YAML op de opdrachtregel verwerken en het verschil tussen de twee yq-tools
category: automatisering
subcategory: Gegevensformaten en parsing
description: YAML lezen en aanpassen in scripts met yq, uitleg van het verschil tussen mikefarah/yq en het Python-pakket yq, veilige in-place wijzigingen en de aanpak in PowerShell.
kind: command
platform: Linux, Windows, macOS
difficulty: gemiddeld
tech: [yq, YAML, Bash, PowerShell]
tags: [yq, yaml, mikefarah, kislyuk, jq, yaml verwerken, in-place, -i, -o json, yq eval, compose, kubernetes manifest, configuratie aanpassen, yaml naar json, yaml wijzigen script, yq versie, convertfrom-yaml]
wp: [B1-K1-W3, B1-K2-W2]
related: [jq-spiekbrief-json-verwerken-scripts, bash-jq-json-verwerken-cli, yaml-valkuilen-inspringing-quotes-types, python-csv-json-yaml-configuratiebestanden]
rights: Schrijfrechten op het bestand bij wijzigen
status: practice
source: yq (mikefarah) documentatie | https://mikefarah.gitbook.io/yq | official | niet live gecontroleerd
source: yq (Python-wrapper om jq) | https://github.com/kislyuk/yq | official | niet live gecontroleerd
---
## Doel

`yq` leest en wijzigt YAML vanaf de opdrachtregel, zoals `jq` dat voor JSON doet. Let op: onder de naam `yq` bestaan twee verschillende programma's met verschillende opties. Controleer eerst welke jij hebt.

## Wanneer gebruik je dit?

- Een waarde uit een compose-bestand of manifest in een script nodig hebben.
- Een instelling in een YAML-bestand automatisch aanpassen in een pijplijn.

## Welke yq heb je?

```bash safe
yq --version
```

| Tool | Herkenning | Eigenschappen |
| --- | --- | --- |
| mikefarah/yq (Go) | versie noemt `mikefarah` | eigen jq-achtige syntaxis, `-i` voor in-place, `-o=json` voor uitvoerformaat |
| kislyuk/yq (Python) | versie volgt het Python-pakket | dunne laag om `jq`, geeft JSON terug, `-y` voor YAML-uitvoer |

Dit artikel gebruikt de Go-versie. Met de Python-versie geven dezelfde leesopdrachten vaak hetzelfde resultaat, maar `-i` en uitvoeropties verschillen. Controleer dat voordat je een script op een andere machine draait.

## Lezen

Voorbeeld `compose.yaml`:

```yaml
services:
  db:
    image: postgres:16
  app:
    image: beheer-rapport:1.0
```

```bash safe
yq '.services.db.image' compose.yaml
yq '.services | keys' compose.yaml
yq -o=json '.' compose.yaml
```

De eerste regel geeft `postgres:16`. De tweede de namen van de services. De derde de hele inhoud als JSON, waarna je met `jq` verder kunt.

## Wijzigen

Zonder `-i` toont yq het resultaat op het scherm en blijft het bestand ongewijzigd. Zo test je eerst:

```bash safe
yq '.services.db.image = "postgres:17"' compose.yaml
```

Dan pas in het bestand schrijven, op een kopie of na een back-up:

```bash change
cp compose.yaml compose.yaml.bak
yq -i '.services.db.image = "postgres:17"' compose.yaml
```

Let op: een bewerking met yq kan opmaak van het bestand wijzigen. Commentaar blijft doorgaans behouden, maar controleer het verschil met `git diff`.

## In PowerShell

Er is geen ingebouwde YAML-cmdlet. Twee werkwijzen:

- yq aanroepen en de JSON verwerken: `yq -o=json '.' compose.yaml | ConvertFrom-Json`
- de externe module `powershell-yaml` met `ConvertFrom-Yaml` gebruiken (zie het artikel over YAML-valkuilen).

```powershell safe
yq -o=json '.' .\compose.yaml | ConvertFrom-Json | Select-Object -ExpandProperty services
```

## Veelvoorkomende fouten

- Scripts schrijven voor de ene yq en uitvoeren met de andere.
- `-i` gebruiken zonder back-up of versiebeheer.
- Aanhalingstekens verkeerd gebruiken: in Bash staat de yq-expressie in enkele aanhalingstekens, anders interpreteert de shell `.`, `$` en `[]`.
- Een waarde als getal wegschrijven terwijl een tekst bedoeld is: `= "3.10"` met aanhalingstekens in de expressie.

## Controle achteraf

Lees de gewijzigde waarde terug met een leesopdracht, controleer `git diff` op onverwachte opmaakwijzigingen en valideer het bestand met de tool die het gebruikt (bijvoorbeeld `docker compose config`).

---
id: xml-verwerken-xmllint-xpath-select-xml
title: XML in scripts verwerken: xmllint, XPath en Select-Xml
category: automatisering
subcategory: Gegevensformaten en parsing
description: XML-bestanden controleren, doorzoeken en aanpassen met xmllint en XPath op Linux en met [xml] en Select-Xml in PowerShell, inclusief namespaces en schemavalidatie.
kind: command
platform: Windows, Linux
difficulty: gemiddeld
tech: [XML, XPath, xmllint, PowerShell]
tags: [xml, xpath, xmllint, select-xml, [xml], xsd, schema, namespace, well-formed, noout, format, config xml, web.config, app.config, attribuut, element, xml valideren, xml parsen]
wp: [B1-K1-W3, B1-K2-W2]
related: [json-yaml-xml-basis-validatie, powershell-csv-json-xml-verwerken, config-bestanden-web-config-appsettings-valkuilen]
rights: Leesrechten op het bestand; schrijfrechten bij opslaan
status: practice
source: Microsoft Learn - Select-Xml | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/select-xml | official | niet live gecontroleerd
source: libxml2 / xmllint | https://gitlab.gnome.org/GNOME/libxml2 | official | niet live gecontroleerd
---
## Doel

XML staat nog in veel configuratiebestanden (`web.config`, `app.config`, taakdefinities). Dit artikel laat zien hoe je een bestand controleert, een waarde met XPath ophaalt en veilig wijzigt.

## Wanneer gebruik je dit?

- Je moet een waarde uit een XML-configuratie lezen in een script.
- Je wilt weten of een bestand geldig XML is voordat een applicatie het inleest.

## Voorbeeldbestand

`servers.xml`:

```text
<servers>
  <server name="web01" rol="web" actief="true">
    <ip>192.0.2.11</ip>
  </server>
  <server name="db01" rol="database" actief="false">
    <ip>192.0.2.21</ip>
  </server>
</servers>
```

## Linux: xmllint

Controleren of het bestand well-formed is (alleen lezen). Geen uitvoer betekent in orde:

```bash safe
xmllint --noout servers.xml
```

Waarden ophalen met XPath:

```bash safe
xmllint --xpath '//server[@actief="true"]/@name' servers.xml
xmllint --xpath 'string(//server[@name="db01"]/ip)' servers.xml
xmllint --format servers.xml
```

De eerste geeft het attribuut als ` name="web01"`, de tweede alleen de tekst `192.0.2.21`. Zonder `string()` krijg je het hele element terug.

Valideren tegen een schema (XSD):

```bash safe
xmllint --noout --schema servers.xsd servers.xml
```

## PowerShell

Een bestand inlezen als XML-object en navigeren als eigenschappen:

```powershell safe
[xml]$doc = Get-Content -Path .\servers.xml -Raw
$doc.servers.server | Select-Object name, rol, actief
```

XPath met `Select-Xml`:

```powershell safe
Select-Xml -Path .\servers.xml -XPath '//server[@actief="true"]' |
    ForEach-Object { $_.Node.name }
```

Wijzigen en opslaan. Maak eerst een kopie:

```powershell change
Copy-Item .\servers.xml .\servers.xml.bak
[xml]$doc = Get-Content -Path .\servers.xml -Raw
$doc.SelectSingleNode('//server[@name="db01"]').SetAttribute('actief', 'true')
$doc.Save((Resolve-Path .\servers.xml))
```

`Save` heeft een volledig pad nodig, omdat .NET een ander werkpad kan hebben dan PowerShell; daarom `Resolve-Path`.

## Namespaces

Heeft het document een `xmlns`, dan werkt een gewone XPath-expressie niet meer. Je moet een prefix koppelen:

```powershell safe
$ns = @{ c = 'http://example.nl/ns/config' }
Select-Xml -Path .\config.xml -XPath '//c:server' -Namespace $ns
```

Bij `xmllint` doe je dit met `local-name()`: `//*[local-name()="server"]`.

## Veelvoorkomende fouten

- Een XPath die niets teruggeeft door een niet-opgegeven namespace.
- `Get-Content` zonder `-Raw` gebruiken voor `[xml]`: werkt meestal, maar `-Raw` is robuuster.
- Bestanden met BOM of verkeerde encodingverklaring (`<?xml version="1.0" encoding="UTF-8"?>`) die niet overeenkomen met de echte codering.
- Een XML-bestand van een onbetrouwbare bron inlezen zonder de parser te beperken; externe entiteiten kunnen risico's geven.

## Controle achteraf

Lees de gewijzigde waarde terug, controleer met `xmllint --noout` of het bestand nog geldig is, en vergelijk het met de back-up.

---
id: regex-oefeningen-met-uitwerking-ip-datum-logregels
title: Regex-oefeningen met uitwerking: IP-adressen, datums, logregels en configuratie
category: automatisering
subcategory: Oefenopdrachten scripting
description: Zes regex-oefeningen met testdata, uitgewerkte patronen voor grep -E, sed en PowerShell, uitleg van valkuilen zoals ongeldige IP-adressen, en beoordelingscriteria.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [regex, Bash, PowerShell, grep, sed]
tags: [regex, reguliere expressies, oefening, oefenopdracht, grep -E, sed, select-string, match, named groups, ip-adres, datum, mac-adres, failed password, commentaar verwijderen, gebruikersnaam validatie, uitwerking, exercise, ankers, quantifiers, groepen]
wp: [B1-K1-W3, B1-K2-W2]
related: [regex-reguliere-expressies-beheer, regex-powershell-bash-praktijk, oefening-log-analyse-top-10-ips, bash-tekstverwerking-awk-sed-cut]
rights: Geen
status: practice
source: GNU grep handleiding | https://www.gnu.org/software/grep/manual/ | official | niet live gecontroleerd
source: Microsoft Learn - about_Regular_Expressions | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_regular_expressions | official | niet live gecontroleerd
---
## Doel

Regex leer je door te oefenen met echte beheerdata. Hieronder staan zes opdrachten met testdata en een uitwerking. Probeer eerst zelf, kijk daarna naar de oplossing. De basis staat in het artikel over reguliere expressies; dit artikel is de oefenmap.

## Testdata

Bestand `test.log`:

```text
Dec  1 10:01:22 srv sshd[1234]: Failed password for invalid user admin from 203.0.113.5 port 52114 ssh2
Dec  1 10:01:25 srv sshd[1234]: Failed password for root from 198.51.100.7 port 40222 ssh2
Dec  1 10:02:00 srv sshd[1240]: Accepted password for jan from 192.168.1.20 port 50000 ssh2
foutieve waarden: 999.1.1.1 en 10.0.0.256
```

## Opdracht 1: IP-adressen vinden

Eenvoudig patroon (vindt ook ongeldige adressen):

```bash safe
grep -Eo '([0-9]{1,3}\.){3}[0-9]{1,3}' test.log
```

Dit levert ook `999.1.1.1` en `10.0.0.256` op. Strikt patroon met geldige octetten (0 tot en met 255):

```bash safe
grep -Eo '\b((25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\b' test.log
```

Dit geeft alleen de drie geldige adressen. In PowerShell:

```powershell safe
[regex]::Matches((Get-Content .\test.log -Raw), '\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b').Value
```

Leerpunt: een regex controleert de vorm, de rest van de logica (is dit adres toegestaan) hoort elders.

## Opdracht 2: gebruiker en bron van mislukte aanmeldingen

Doel: per mislukte aanmelding `gebruiker bronadres`.

```bash safe
sed -nE 's/.*Failed password for (invalid user )?([^ ]+) from ([0-9.]+) .*/\2 \3/p' test.log
```

Uitkomst: `admin 203.0.113.5` en `root 198.51.100.7`. De groep `(invalid user )?` is optioneel, daarom pak je de gebruikersnaam uit groep 2.

```powershell safe
Select-String -Path .\test.log -Pattern 'Failed password for (?:invalid user )?(?<user>\S+) from (?<ip>\S+)' |
    ForEach-Object { '{0} {1}' -f $_.Matches[0].Groups['user'].Value, $_.Matches[0].Groups['ip'].Value }
```

Benoemde groepen (`?<user>`) maken het patroon leesbaar.

## Opdracht 3: datums in ISO-formaat

Vind `jjjj-mm-dd` met een geldige maand en dag-vorm:

```bash safe
echo "2026-12-02 en 2026-13-45 en 2026-1-2" | grep -Eo '\b[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])\b'
```

Alleen `2026-12-02` blijft over. Let op: dit controleert niet of 31 februari bestaat. Gebruik daarvoor een datumfunctie, zie het artikel over datumverwerking.

## Opdracht 4: MAC-adressen

```bash safe
echo "00:1A:2b:3C:4d:5E aa-bb-cc-dd-ee-ff 00:1A:2b" | grep -Eo '\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b'
```

Beide volledige adressen komen terug, het onvolledige niet.

## Opdracht 5: commentaar en lege regels uit een config halen

```bash safe
grep -Ev '^\s*(#|$)' sshd_config
```

`^\s*#` is een regel die (na spaties) met `#` begint, `^\s*$` een lege regel. `-v` keert de selectie om. In PowerShell:

```powershell safe
Get-Content .\config.ini | Where-Object { $_ -notmatch '^\s*(#|$)' }
```

## Opdracht 6: gebruikersnaam valideren

Eis: 3 tot 20 tekens, begint met een kleine letter, daarna kleine letters, cijfers of punt.

```text
^[a-z][a-z0-9.]{2,19}$
```

Testwaarden: `j.jansen` geldig; `J.Jansen` ongeldig (hoofdletter); `ab` ongeldig (te kort); `1jan` ongeldig (begint met cijfer). In PowerShell is `-match` standaard niet hoofdlettergevoelig: gebruik `-cmatch` voor een hoofdlettergevoelige test.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Ankers | `^` en `$` of `\b` gebruikt waar nodig | Patroon matcht ook midden in een langer woord |
| Precisie | Ongeldige waarden worden afgewezen of bewust benoemd | Alleen geldige testdata geprobeerd |
| Leesbaarheid | Benoemde groepen of toelichting | Onleesbaar patroon zonder uitleg |
| Testen | Ook randgevallen getest | Eén voorbeeld |
| Grenzen | Weet dat regex vorm controleert, geen betekenis | Gebruikt regex voor alles, ook voor datumlogica |

## Veelvoorkomende fouten

- `grep -E` met `\d`: dat werkt niet in elke grep. Gebruik `[0-9]`.
- Vergeten dat `.` elk teken is: schrijf `\.` voor een echte punt.
- Hebzuchtige patronen (`.*`) die te veel pakken.
- Hoofdlettergevoeligheid verschillend tussen tools.

## Controle achteraf

Test elk patroon op minimaal één geldige, één ongeldige en één randwaarde, en vergelijk het aantal treffers met wat je verwacht.

---
id: datum-en-tijd-in-scripts-iso-8601-tijdzones
title: Datum en tijd in scripts: ISO 8601, UTC, rekenen met dagen en parsen in PowerShell, Bash en Python
category: automatisering
subcategory: Gegevensformaten en parsing
description: Betrouwbaar met datums werken in beheerscripts: vaste formaten, UTC in logs, bestanden ouder dan N dagen, tekst omzetten naar datum met een expliciet formaat en valkuilen rond cultuur en zomertijd.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, Python]
tags: [datum, tijd, date, get-date, iso 8601, utc, tijdzone, timezone, parseexact, strptime, timedelta, zomertijd, dst, epoch, bestandsnaam met datum, ouder dan, rekenen met datums, cultuur, invariant, datetime, datumformaat]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-oude-bestanden-opruimen-whatif, oefening-back-up-met-rotatie, regex-oefeningen-met-uitwerking-ip-datum-logregels, powershell-logging-transcript-functies]
rights: Geen
status: practice
source: Microsoft Learn - Get-Date | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-date | official | niet live gecontroleerd
source: GNU coreutils - date invocation | https://www.gnu.org/software/coreutils/manual/html_node/date-invocation.html | official | niet live gecontroleerd
source: Python documentatie - datetime | https://docs.python.org/3/library/datetime.html | official | niet live gecontroleerd
---
## Doel

Datums veroorzaken in scripts stille fouten: een back-up die op de verkeerde dag wordt gerouleerd, een logregel in de verkeerde tijdzone, een `12-02-2026` die als 2 december of als 12 februari wordt gelezen. Dit artikel geeft vaste afspraken en de bijbehorende commando's.

## Wanneer gebruik je dit?

- Je maakt bestandsnamen of logregels met een tijdstempel.
- Je wilt bestanden ouder dan een aantal dagen vinden.
- Je leest een datum uit tekst of CSV.

## Afspraken

1. Gebruik voor bestandsnamen `jjjj-MM-dd` (of `jjjjMMdd`): ze sorteren alfabetisch ook chronologisch.
2. Schrijf logs bij voorkeur in UTC, of met expliciete tijdzone-offset, zoals `2026-12-02T08:30:00Z`.
3. Lees tekst nooit met een gok op het formaat. Geef het formaat expliciet op.
4. Reken met dagen via datumfuncties, niet met seconden in je hoofd: zomertijd maakt een dag soms 23 of 25 uur.

## Huidige datum en tijd

```bash safe
date +%F
date +%Y-%m-%dT%H:%M:%S%z
date -u +%Y-%m-%dT%H:%M:%SZ
```

```powershell safe
Get-Date -Format 'yyyy-MM-dd'
Get-Date -Format 'yyyy-MM-ddTHH:mm:sszzz'
(Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
```

```python safe
from datetime import datetime, timezone

print(datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
```

## Rekenen met datums

```bash safe
date -d '7 days ago' +%F
date -d '2026-12-02 + 30 days' +%F
```

`date -d` is GNU-date (Linux). Op macOS of BSD zijn de opties anders (`-v`).

```powershell safe
(Get-Date).AddDays(-7)
(New-TimeSpan -Start '2026-12-01' -End '2026-12-25').Days
```

```python safe
from datetime import date, timedelta

print(date.today() - timedelta(days=7))
```

## Bestanden ouder dan N dagen

```bash safe
find /var/backups -name 'backup-*.tar.gz' -mtime +14
```

```powershell safe
Get-ChildItem C:\Backups -Filter 'backup-*.zip' |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-14) }
```

Dit zijn leesopdrachten. Pas na controle van de lijst voeg je een verwijdercommando toe, zie het artikel over oude bestanden opruimen.

## Tekst naar datum, met expliciet formaat

```powershell safe
[datetime]::ParseExact('02-12-2026', 'dd-MM-yyyy', [cultureinfo]::InvariantCulture)
```

```python safe
from datetime import datetime

print(datetime.strptime("02-12-2026", "%d-%m-%Y").date())
```

```bash safe
date -d '2026-12-02' +%F
```

> [!LET OP] In PowerShell kunnen `[datetime]'12/02/2026'` en `Get-Date -Date '12/02/2026'` een andere dag opleveren, omdat een cast de invariante cultuur (maand eerst) gebruikt en de cmdlet de huidige cultuur. Controleer dit op je systeem en gebruik `ParseExact` om het te vermijden.

## Tijdzones en zomertijd

- Sla tijdstippen op in UTC en toon ze pas bij weergave in lokale tijd.
- In Python: `zoneinfo.ZoneInfo('Europe/Amsterdam')` kent zomertijd, een vaste `timedelta(hours=1)` niet.
- Een geplande taak om 02:30 lokale tijd draait niet of dubbel op de dagen waarop de klok verspringt. Plan kritieke taken niet in dat uur.

## Veelvoorkomende fouten

- Bestandsnamen met `dd-MM-jjjj`: sorteert verkeerd.
- Een datum uit een CSV laten raden door de cultuur van de machine.
- Logs in lokale tijd samenvoegen van servers in verschillende tijdzones.
- Rekenen met `86400` seconden per dag.

## Controle achteraf

Test het script met drie datums: een gewone, een rond de jaarwisseling en een rond de zomertijdwisseling. Controleer dat de uitkomst klopt en dat een tweede parse van het resultaat dezelfde datum geeft.

---
id: string-verwerking-recepten-bash-powershell
title: Stringverwerking-recepten: knippen, vervangen, splitsen en opmaken in Bash en PowerShell
category: automatisering
subcategory: Gegevensformaten en parsing
description: Praktische recepten naast elkaar voor Bash-parameter-expansie en PowerShell-operators: voorvoegsel en achtervoegsel verwijderen, vervangen, splitsen, hoofdletters, padnamen en quotes.
kind: reference
platform: Windows, Linux
difficulty: beginner
tech: [Bash, PowerShell]
tags: [string, tekst, parameter expansion, ${var#}, ${var%}, replace, split, join, trim, substring, padleft, upper, lower, basename, dirname, split-path, quotes, single quotes, double quotes, -replace, -split, tekstverwerking, strings]
wp: [B1-K1-W3]
related: [bash-tekstverwerking-awk-sed-cut, powershell-basis, bash-scriptbasis, regex-oefeningen-met-uitwerking-ip-datum-logregels]
rights: Geen
status: practice
source: GNU Bash handleiding - Shell parameter expansion | https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html | official | niet live gecontroleerd
source: Microsoft Learn - about_Comparison_Operators | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_comparison_operators | official | niet live gecontroleerd
---
## Doel

Veel beheerscripts bestaan voor een groot deel uit tekst knippen en plakken. Dit overzicht zet de gangbare bewerkingen naast elkaar voor Bash en PowerShell, zodat je niet voor elke kleinigheid `sed` of een regex hoeft te gebruiken.

## Wanneer gebruik je dit?

- Je haalt een bestandsnaam, extensie of domein uit een pad of adres.
- Je maakt of normaliseert gebruikersnamen en hostnamen.
- Je splitst een regel op een scheidingsteken.

## Vergelijking

Neem `pad="/var/log/app/fout.2026-12-02.log"` in Bash en `$pad = 'C:\Logs\fout.2026-12-02.log'` in PowerShell.

| Doel | Bash | PowerShell |
| --- | --- | --- |
| Lengte | `${#pad}` | `$pad.Length` |
| Bestandsnaam | `${pad##*/}` of `basename "$pad"` | `Split-Path $pad -Leaf` |
| Map | `${pad%/*}` of `dirname "$pad"` | `Split-Path $pad -Parent` |
| Extensie | `${pad##*.}` | `[IO.Path]::GetExtension($pad)` |
| Vervang eerste | `${pad/fout/info}` | `$pad.Replace('fout','info')` |
| Vervang alles | `${pad//-/_}` | `$pad -replace '-','_'` |
| Hoofdletters | `${naam^^}` | `$naam.ToUpper()` |
| Kleine letters | `${naam,,}` | `$naam.ToLower()` |
| Delen | `${naam:0:3}` | `$naam.Substring(0,3)` |
| Standaardwaarde | `${var:-standaard}` | `if (-not $var) { $var = 'standaard' }` |
| Splitsen | `IFS=';' read -ra delen <<< "$regel"` | `$regel -split ';'` |
| Samenvoegen | `IFS=,; echo "${lijst[*]}"` | `$lijst -join ','` |
| Spaties wissen | `${var##*( )}` (extglob) of `xargs` | `$var.Trim()` |

In PowerShell is `.Replace()` letterlijk en hoofdlettergevoelig, terwijl `-replace` een reguliere expressie gebruikt en standaard niet hoofdlettergevoelig is. Een punt in `-replace '.'` is dus elk teken.

## Veelgebruikte voorbeelden

Extensie en naam zonder extensie uit een bestandsnaam:

```bash safe
bestand="rapport.2026-12-02.csv"
echo "${bestand%.*}"
echo "${bestand##*.}"
```

Het voorvoegsel `%.*` haalt de kortste match van achteren weg, `##*.` de langste match van voren. Uitkomst: `rapport.2026-12-02` en `csv`.

```powershell safe
$bestand = 'rapport.2026-12-02.csv'
[IO.Path]::GetFileNameWithoutExtension($bestand)
[IO.Path]::GetExtension($bestand)
```

Een e-mailadres splitsen:

```bash safe
adres="j.jansen@example.nl"
echo "${adres%@*}"
echo "${adres#*@}"
```

```powershell safe
$adres = 'j.jansen@example.nl'
$adres.Split('@')[0]
$adres.Split('@')[1]
```

Een gebruikersnaam normaliseren (kleine letters, spaties weg):

```powershell safe
('  Jan.Jansen ').Trim().ToLower()
```

## Opmaak

```powershell safe
'{0}: {1:N1} GB vrij' -f 'C:', 12.3456
'42'.PadLeft(5, '0')
```

De eerste geeft `C:: 12,3 GB vrij` in een Nederlandse cultuur en `12.3` in een Engelse; de cultuur bepaalt het decimaalteken. Gebruik voor bestandsuitvoer een vaste cultuur.

```bash safe
printf '%05d\n' 42
printf '%-10s %s\n' 'naam' 'waarde'
```

## Quotes

| Situatie | Bash | PowerShell |
| --- | --- | --- |
| Letterlijk, geen variabelen | `'tekst $x'` | `'tekst $x'` |
| Met variabelen | `"tekst $x"` | `"tekst $x"` |
| Spatie in een pad | `"$pad"` altijd tussen quotes | `"$pad"` of `-LiteralPath` |

Een niet-gequote variabele in Bash wordt bij spaties opgesplitst en kan jokertekens expanderen. Zet variabelen vrijwel altijd tussen dubbele aanhalingstekens.

## Veelvoorkomende fouten

- In Bash `${var%%.*}` en `${var%.*}` door elkaar halen: dubbel is de langste match.
- In PowerShell `-replace` gebruiken op een pad met punten of haakjes zonder escapen.
- `-split` met een regex-teken zoals `|` of `.` zonder `[regex]::Escape`.
- Een variabele ongequote gebruiken in Bash.

## Controle achteraf

Test elke bewerking met een waarde met spaties, hoofdletters en een speciaal teken, en controleer dat de uitkomst die vorm houdt.

---
id: cron-versus-windows-taakplanner-vergelijking
title: Cron en Windows Taakplanner vergeleken: dezelfde taak op beide platforms inplannen
category: automatisering
subcategory: Plannen en taken
description: Vergelijking van cron en de Windows Taakplanner op planning, omgeving, rechten, logging, gemiste runs en overlap, met dezelfde back-uptaak uitgewerkt voor Linux en Windows.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [cron, Task Scheduler, PowerShell, Bash]
tags: [cron, taakplanner, task scheduler, schtasks, register-scheduledtask, crontab, flock, multipleinstances, startwhenavailable, vergelijking, plannen, geplande taak, overlap, gemiste run, lasttaskresult, scheduled task, windows en linux]
wp: [B1-K1-W3, B1-K2-W2]
related: [linux-cron-crontab, geplande-taak-powershell, cron-versus-systemd-timer, windows-taakplanner-troubleshooting, bash-flock-lockbestand-enkele-instantie]
rights: Gebruiker voor eigen crontab; beheerder voor taken als SYSTEM
status: practice
source: Microsoft Learn - ScheduledTasks module | https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/ | official | niet live gecontroleerd
source: man7.org - crontab(5) | https://man7.org/linux/man-pages/man5/crontab.5.html | official | niet live gecontroleerd
---
## Doel

Wie op beide platforms beheert, loopt tegen dezelfde vragen aan: wanneer draait de taak, onder welk account, waar staat de log, wat gebeurt er als de machine uit stond. Dit overzicht zet de antwoorden naast elkaar.

## Wanneer gebruik je dit?

- Je moet een bestaande Linux-taak op Windows nabouwen of andersom.
- Je zoekt waarom een taak op het ene platform wel werkt en op het andere niet.

## Vergelijking

| Onderwerp | cron | Windows Taakplanner |
| --- | --- | --- |
| Tijdsyntaxis | vijf velden `m u dag maand weekdag` | triggers: eenmalig, dagelijks, wekelijks, bij opstarten, bij aanmelden, bij gebeurtenis |
| Account | de eigenaar van de crontab (of een veld in `/etc/crontab`) | kies een gebruiker of `SYSTEM`; wachtwoord nodig voor een gebruiker zonder aangemelde sessie |
| Omgeving | zeer beperkt, korte `PATH` | profiel afhankelijk van het account; werkmap vaak `System32` |
| Logging | geen eigen log; uitvoer per mail of omleiden naar een bestand | geschiedenis per taak (moet aan staan) en `LastTaskResult` |
| Gemiste run (machine uit) | wordt overgeslagen, tenzij anacron of systemd-timer met `Persistent` | instelling "zo snel mogelijk starten na een gemiste run" |
| Overlap | geen bescherming, zelf met `flock` | instelling voor meerdere exemplaren, bijvoorbeeld negeren |
| Verhoogde rechten | via root of sudo | uitvoeren met hoogste voorrechten |
| Controleren | `crontab -l` | `Get-ScheduledTask`, `Get-ScheduledTaskInfo` |

## Dezelfde taak: dagelijks om 02:00, geen overlap, met logbestand

### Linux

```bash change
crontab -e
```

Regel in de crontab:

```text
0 2 * * * flock -n /var/lock/backup.lock /usr/local/bin/backup.sh >> /var/log/backup.log 2>&1
```

`flock -n` stopt als de vorige run nog loopt, `>> ... 2>&1` bewaart uitvoer en fouten. Gebruik absolute paden: cron kent jouw `PATH` niet.

```bash safe
crontab -l
```

### Windows

```powershell change admin
$actie = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument '-NoProfile -ExecutionPolicy Bypass -File C:\Scripts\backup.ps1'
$trigger = New-ScheduledTaskTrigger -Daily -At 02:00
$instellingen = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'Backup dagelijks' -Action $actie -Trigger $trigger `
    -Settings $instellingen -Principal $principal
```

`-ExecutionPolicy Bypass` omzeilt het uitvoeringsbeleid voor dit proces; gebruik liever een ondertekend script of `RemoteSigned` als jouw beleid dat vraagt. Het script schrijft zijn eigen logbestand.

```powershell safe
Get-ScheduledTaskInfo -TaskName 'Backup dagelijks' | Select-Object LastRunTime, LastTaskResult, NextRunTime
```

`LastTaskResult` van `0` betekent dat de taak met succes is afgerond.

## Veelvoorkomende fouten

- cron: relatief pad of een programma dat alleen in jouw interactieve `PATH` staat.
- cron: een `%`-teken in de commandoregel, dat in crontab een speciale betekenis heeft en een escape nodig heeft.
- Taakplanner: de taak draait als gebruiker met een netwerkshare die niet beschikbaar is zonder aangemelde sessie.
- Taakplanner: de werkmap is niet de scriptmap; gebruik absolute paden.
- Geen logging, zodat een fout pas weken later opvalt.

## Controle achteraf

Start de taak handmatig (`Start-ScheduledTask`, of het script direct uit cron-omgeving met `env -i`), controleer het resultaat en logbestand, en kijk de volgende dag of de run op tijd draaide.

---
id: idempotentie-voorbeelden-voor-en-na-scripts
title: Idempotentie in scripts: tien voor-en-na-voorbeelden in Bash en PowerShell
category: automatisering
subcategory: Scriptkwaliteit
description: Tien concrete patronen om een script herhaalbaar te maken zonder dubbel werk of fouten: regel toevoegen, map, gebruiker, service, firewallregel, symlink, download en meer, met een testmethode.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [Bash, PowerShell]
tags: [idempotent, idempotentie, herhaalbaar, voor en na, mkdir -p, grep -q, ln -sfn, get-localuser, set-itemproperty, new-netfirewallrule, test-path, dubbel uitvoeren, rerun, desired state, patroon, script herhaalbaar, twee keer draaien]
wp: [B1-K1-W3, B1-K2-W2]
related: [veilig-scripten-checklist-idempotentie, bash-locatie-onafhankelijk-idempotent-script, ansible-command-shell-idempotent-changed-when-creates, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
rights: Verschilt per voorbeeld
status: practice
source: GNU Bash handleiding | https://www.gnu.org/software/bash/manual/ | official | niet live gecontroleerd
source: Microsoft Learn - PowerShell | https://learn.microsoft.com/en-us/powershell/ | official | niet live gecontroleerd
---
## Doel

Een script is idempotent als twee keer draaien hetzelfde eindresultaat geeft als een keer, zonder fouten of dubbele regels. Dat maakt scripts veilig om te herhalen na een storing en geschikt voor geplande uitvoering. Hier staan tien patronen als voor-en-na.

## Wanneer gebruik je dit?

- Je script wordt na een fout opnieuw gestart.
- Het script draait volgens schema en mag niets opnieuw doen als alles al klopt.

## Het principe: controleer, dan wijzig

Elk patroon volgt dezelfde vorm: kijk of de gewenste toestand al bestaat; zo ja, doe niets; zo nee, maak hem.

## De voorbeelden

### 1. Een regel aan een bestand toevoegen

Niet idempotent: elke run voegt dezelfde regel opnieuw toe.

```bash change
echo "export EDITOR=vim" >> ~/.bashrc
```

Idempotent:

```bash change
grep -qxF 'export EDITOR=vim' ~/.bashrc || echo 'export EDITOR=vim' >> ~/.bashrc
```

### 2. Een map aanmaken

`mkdir /srv/data` geeft een fout als de map bestaat. Beter:

```bash change
mkdir -p /srv/data
```

```powershell change
New-Item -ItemType Directory -Path C:\Data -Force | Out-Null
```

`-Force` maakt de map als hij ontbreekt en geeft geen fout als hij bestaat.

### 3. Een gebruiker aanmaken

```bash change
id jan >/dev/null 2>&1 || useradd -m jan
```

```powershell change admin
if (-not (Get-LocalUser -Name 'jan' -ErrorAction SilentlyContinue)) {
    New-LocalUser -Name 'jan' -NoPassword
}
```

`-NoPassword` is hier alleen voor het voorbeeld; in een echt script stel je een wachtwoord op een veilige manier in, zie het artikel over geheimen.

### 4. Een service aanzetten

```bash change
systemctl enable --now nginx
```

`enable --now` is idempotent: staat de service al aan en draait hij, dan gebeurt er niets. In PowerShell:

```powershell change admin
Set-Service -Name Spooler -StartupType Automatic
if ((Get-Service Spooler).Status -ne 'Running') { Start-Service Spooler }
```

### 5. Een registerwaarde zetten

`Set-ItemProperty` overschrijft de waarde en is daarmee idempotent als de sleutel bestaat. Maak de sleutel eerst:

```powershell change admin
$pad = 'HKLM:\SOFTWARE\Beheer'
if (-not (Test-Path $pad)) { New-Item -Path $pad -Force | Out-Null }
Set-ItemProperty -Path $pad -Name Omgeving -Value 'Productie'
```

### 6. Een firewallregel toevoegen

```powershell change admin
if (-not (Get-NetFirewallRule -DisplayName 'Beheer-HTTPS' -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName 'Beheer-HTTPS' -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
}
```

### 7. Een symbolische link

```bash change
ln -sfn /opt/app/releases/2026-12-02 /opt/app/current
```

`-f` overschrijft een bestaande link en `-n` voorkomt dat een bestaande map-link wordt gevolgd.

### 8. Een bestand alleen downloaden als het ontbreekt

```bash change
[ -f /tmp/tool.tar.gz ] || curl -fsSL -o /tmp/tool.tar.gz https://example.nl/tool.tar.gz
```

Controleer na het downloaden een checksum, anders kan een half bestand blijven staan.

### 9. Een instelling in een configbestand vervangen

Een specifiek patroon is idempotent: twee keer vervangen geeft hetzelfde resultaat.

```bash change
sed -i 's/^PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
```

Staat de regel er niet, dan doet `sed` niets. Voeg dan een controle toe die de regel aanmaakt, en test de configuratie met `sshd -t` voordat je de service herlaadt.

### 10. Een geplande taak

```powershell change admin
Register-ScheduledTask -TaskName 'Backup dagelijks' -Action $actie -Trigger $trigger -Force
```

`-Force` overschrijft een bestaande taak met dezelfde naam in plaats van een fout te geven.

## Testmethode

1. Draai het script op een testomgeving.
2. Draai het meteen nog eens. De tweede run mag niets wijzigen en geen fouten geven.
3. Vergelijk de toestand: een checksum van het configbestand, het aantal regels, de lijst met gebruikers.
4. Sloop de toestand handmatig (verwijder de map) en draai opnieuw: het script herstelt.

## Veelvoorkomende fouten

- `>>` in plaats van een controle voor het schrijven.
- `-ErrorAction SilentlyContinue` zo breed toepassen dat echte fouten ook verdwijnen.
- Alleen controleren of iets bestaat, niet of het de juiste waarde heeft.
- Een script dat bij een tweede run een andere waarde genereert (willekeurige wachtwoorden) en daarmee bestaande accounts breekt.

## Controle achteraf

Twee runs achter elkaar, de tweede zonder wijzigingen en zonder foutmeldingen.

---
id: psscriptanalyzer-powershell-scripts-controleren
title: PSScriptAnalyzer: PowerShell-scripts statisch controleren op kwaliteit en risico
category: automatisering
subcategory: Scriptkwaliteit
description: PSScriptAnalyzer installeren en gebruiken met Invoke-ScriptAnalyzer: regels, ernst, uitzonderingen, instellingenbestand en een exitcode voor een pijplijn.
kind: command
platform: Windows, Linux, macOS (PowerShell)
difficulty: gemiddeld
tech: [PowerShell, PSScriptAnalyzer]
tags: [psscriptanalyzer, invoke-scriptanalyzer, linter, statische analyse, lint, powershell kwaliteit, PSAvoidUsingWriteHost, PSAvoidUsingPlainTextForPassword, PSUseApprovedVerbs, ExcludeRule, Severity, settings, ci, pipeline, code review, suppressmessage]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-pester-beheerscripts-testen, bash-shellcheck-testen-kwaliteit, script-code-review-checklist-template, powershell-shouldprocess-wijzigingen-veilig-uitvoeren]
rights: Geen voor uitvoeren; installeren van een module vraagt toestemming voor de PowerShell Gallery
status: official
source: PSScriptAnalyzer op GitHub | https://github.com/PowerShell/PSScriptAnalyzer | official | niet live gecontroleerd
source: Microsoft Learn - PSScriptAnalyzer | https://learn.microsoft.com/en-us/powershell/utility-modules/psscriptanalyzer/overview | official | niet live gecontroleerd
---
## Doel

PSScriptAnalyzer is de linter voor PowerShell. Hij leest je script zonder het uit te voeren en meldt fouten, onveilige constructies en afwijkingen van goede stijl. Daarmee vang je problemen vóór een review of uitrol.

## Wanneer gebruik je dit?

- Voor je een script oplevert of een pull request opent.
- In een pijplijn, zodat elk script wordt gecontroleerd.

## Installeren

Het installeren haalt een module op van de PowerShell Gallery en is een wijziging voor de huidige gebruiker.

```powershell change
Install-Module -Name PSScriptAnalyzer -Scope CurrentUser
```

## Gebruiken

Een bestand of map controleren (alleen lezen):

```powershell safe
Invoke-ScriptAnalyzer -Path .\Import-Gebruikers.ps1
Invoke-ScriptAnalyzer -Path .\scripts -Recurse
```

Alleen fouten en waarschuwingen tonen:

```powershell safe
Invoke-ScriptAnalyzer -Path .\scripts -Recurse -Severity Error, Warning
```

De uitvoer heeft kolommen als `RuleName`, `Severity`, `ScriptName`, `Line` en `Message`.

## Veelvoorkomende regels

| Regel | Waarschuwt voor |
| --- | --- |
| `PSAvoidUsingWriteHost` | `Write-Host` voor uitvoer die je wilt kunnen doorgeven of loggen |
| `PSAvoidUsingPlainTextForPassword` | wachtwoordparameter als gewone tekst in plaats van `SecureString` |
| `PSAvoidUsingConvertToSecureStringWithPlainText` | een wachtwoord in leesbare tekst in de code |
| `PSAvoidUsingInvokeExpression` | `Invoke-Expression`, een injectierisico |
| `PSUseApprovedVerbs` | functienamen met een niet-goedgekeurd werkwoord |
| `PSAvoidUsingCmdletAliases` | aliassen zoals `gci` of `?` in scripts |
| `PSUseShouldProcessForStateChangingFunctions` | wijzigende functie zonder `-WhatIf`-ondersteuning |
| `PSUseDeclaredVarsMoreThanAssignments` | variabele die een waarde krijgt maar nooit wordt gebruikt |

## Regels aan- of uitzetten

Een regel overslaan voor deze run:

```powershell safe
Invoke-ScriptAnalyzer -Path .\script.ps1 -ExcludeRule PSAvoidUsingWriteHost
```

Een bewuste uitzondering in de code, met reden:

```powershell
[Diagnostics.CodeAnalysis.SuppressMessageAttribute('PSAvoidUsingWriteHost', '', Justification = 'Interactieve statusregel')]
param()
```

Houd uitzonderingen zeldzaam en motiveer ze, anders verliest de controle zijn waarde.

## Instellingenbestand

Voor een team leg je de regels vast in een bestand `PSScriptAnalyzerSettings.psd1`:

```powershell
@{
    Severity     = @('Error', 'Warning')
    ExcludeRules = @('PSAvoidUsingWriteHost')
}
```

```powershell safe
Invoke-ScriptAnalyzer -Path .\scripts -Recurse -Settings .\PSScriptAnalyzerSettings.psd1
```

## Gebruik in een pijplijn

Laat de pijplijn falen bij fouten:

```powershell safe
$bevindingen = Invoke-ScriptAnalyzer -Path .\scripts -Recurse -Severity Error
$bevindingen | Format-Table RuleName, ScriptName, Line, Message -AutoSize
if ($bevindingen) { exit 1 }
```

Een exitcode anders dan 0 laat de stap in de meeste pijplijnen mislukken.

## Veelvoorkomende fouten

- Waarschuwingen negeren omdat het script toch draait: een linter vindt juist wat nu nog werkt maar later niet.
- Alle regels uitzetten om groen te krijgen.
- Alleen de linter vertrouwen: hij vindt geen logische fouten. Combineer met Pester-tests en een review.
- De module in de pijplijn zonder vaste versie installeren.

## Controle achteraf

Draai de analyse opnieuw na je aanpassingen: het aantal bevindingen moet dalen, en het script moet nog steeds slagen in je tests.

---
id: script-code-review-checklist-template
title: Code-review-checklist voor beheerscripts: template met blokkerende en niet-blokkerende punten
category: automatisering
subcategory: Scriptkwaliteit
description: Een bruikbare checklist voor het nakijken van PowerShell- en Bash-scripts in een pull request: doel, veiligheid, geheimen, foutafhandeling, idempotentie, logging, tests en documentatie, met een ernstschaal en commentaarsjabloon.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, Git]
tags: [code review, review, checklist, pull request, script review, beoordeling, kwaliteit, blokkerend, nit, reviewer, auteur, whatif, dry-run, foutafhandeling, geheimen, logging, rollback, template, peer review, vier-ogen]
wp: [B1-K1-W3, B1-K2-W2]
related: [script-injectie-en-geheimen-reviewchecklist, veilig-scripten-checklist-idempotentie, github-issues-pull-requests-werkwijze-gh-cli, psscriptanalyzer-powershell-scripts-controleren]
rights: Geen
status: practice
source: Google Engineering Practices - Code Review | https://google.github.io/eng-practices/review/ | practice | niet live gecontroleerd
---
## Doel

Een review van een beheerscript is meer dan lezen of het "werkt". Het script kan ook bestanden verwijderen, accounts wijzigen of een geheim lekken. Deze template geeft de reviewer en de auteur dezelfde lijst, zodat de beoordeling herhaalbaar is. Het artikel over injectie en geheimen gaat dieper op die twee onderwerpen.

## Wanneer gebruik je dit?

- Elk script dat op meer dan een systeem draait of iets wijzigt, gaat langs deze lijst.
- Je wilt in een team vaste afspraken over wat "klaar" is.

## Ernstschaal

| Niveau | Betekenis | Gevolg |
| --- | --- | --- |
| Blokkerend | kan schade, datalek of onbedoeld verlies geven | niet mergen voor het is opgelost |
| Belangrijk | bug of onderhoudsrisico | oplossen of onderbouwd uitstellen |
| Nit | stijl of voorkeur | optioneel |

## De checklist

### 1. Doel en scope

- De beschrijving zegt wat het script doet, op welke systemen en onder welk account.
- Het script doet niet meer dan nodig. Een opruimscript raakt alleen de bedoelde map en patronen.

### 2. Veiligheid

- Wijzigende of verwijderende acties hebben een testmodus (`-WhatIf`, `--dry-run`) en die is standaard veilig of duidelijk.
- Paden en variabelen zijn gequote. Geen lege variabele in een `rm -rf "$map/"`.
- Geen `Invoke-Expression`, `eval` of ongecontroleerde invoer in een commandoregel.
- Rechten: het script vraagt niet meer dan nodig.

### 3. Geheimen

- Geen wachtwoorden, tokens of sleutels in code, voorbeelden, logs of commitgeschiedenis.
- Geheimen komen uit een kluis of omgeving, zie het artikel over geheimen buiten scripts.

### 4. Foutafhandeling

- Bij een fout stopt het script of meldt het, in plaats van door te gaan op onzin (`set -euo pipefail`, `$ErrorActionPreference = 'Stop'`).
- De exitcode klopt: 0 bij succes, ongelijk aan 0 bij een fout.
- Een mislukte stap laat geen half resultaat achter zonder dat dat zichtbaar is.

### 5. Herhaalbaarheid

- Twee keer draaien geeft hetzelfde resultaat, zonder fouten.
- Dubbel starten wordt voorkomen waar dat nodig is (lock).

### 6. Logging en uitvoer

- Per actie een logregel met tijdstip en resultaat, zonder geheimen.
- Uitvoer voor mensen en voor machines is gescheiden (stdout en stderr).

### 7. Testen

- Er is bewijs: een dry-run, testmachine of geautomatiseerde test (Pester, bats).
- Randgevallen zijn bekeken: lege invoer, spaties in namen, speciale tekens, niet-bestaand pad.
- De linter is gedraaid (PSScriptAnalyzer, ShellCheck) en bevindingen zijn behandeld.

### 8. Terugdraaien

- Het PR noemt hoe je de wijziging ongedaan maakt of wat de back-upstap is.

### 9. Leesbaarheid en documentatie

- Namen zijn duidelijk, magische getallen hebben een naam, de header beschrijft gebruik en parameters.
- Een changelog of PR-beschrijving noemt wat er veranderde.

## Commentaarsjabloon voor de reviewer

```text
[blokkerend] regel 42: $map kan leeg zijn, waardoor "rm -rf $map/*" op / uitkomt.
Voorstel: controleren met [ -n "$map" ] en een pad-prefix, of ${map:?} gebruiken.
```

Een goed commentaar noemt het niveau, de plek, het risico en een voorstel.

## Tips voor een goede review

- Review klein: zo'n 200 regels per keer is te overzien.
- Draai het script, lees het niet alleen. Probeer het te laten falen.
- Vraag naar het "waarom" van uitzonderingen op de lijst.
- Auteurs doorlopen de lijst zelf vóór ze om review vragen.

## Veelvoorkomende fouten

- Alleen op stijl letten en de risico's overslaan.
- Een review zonder het script uit te voeren.
- Elk punt als blokkerend behandelen, waardoor niemand nog reviewt.
- De checklist als formaliteit afvinken zonder naar de code te kijken.

## Controle achteraf

Na de merge: draait het script in de doelomgeving zoals beschreven, en is het commentaar uit de review verwerkt in de code of in de documentatie?

---
id: script-lifecycle-versie-changelog-documentatie-uitfasering
title: Levenscyclus van een beheerscript: versie, changelog, documentatie en uitfasering
category: automatisering
subcategory: Scriptkwaliteit
description: Een beheerscript beheren van eerste versie tot uitfasering: semantische versienummers, een changelog, ingebouwde help in PowerShell en Bash, eigenaarschap en een scriptinventaris.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, Git]
tags: [script lifecycle, levenscyclus, versie, semver, changelog, keep a changelog, documentatie, comment-based help, get-help, usage, --help, eigenaar, uitfasering, deprecated, scriptinventaris, release, tag, onderhoud, naslag]
wp: [B1-K1-W3, B1-K2-W2]
related: [git-tags-releases-hooks-precommit, powershell-config-json-psd1-scripts, makefiles-taskrunners-beheertaken, script-code-review-checklist-template]
rights: Geen
status: practice
source: Semantic Versioning | https://semver.org/ | official | niet live gecontroleerd
source: Keep a Changelog | https://keepachangelog.com/ | official | niet live gecontroleerd
---
## Doel

Een script dat een paar jaar meegaat, heeft eigenaar, versie, documentatie en een einde nodig. Zonder dat weet niemand welke versie draait, wat er is veranderd en of het script nog gebruikt wordt. Dit artikel beschrijft een lichte aanpak.

## Wanneer gebruik je dit?

- Een script wordt door meer dan een persoon of op meer dan een server gebruikt.
- Je krijgt vragen als "welke versie staat op server X?" of "waarom doet het opeens iets anders?".

## Stap 1: versienummering

Gebruik drie getallen, `MAJOR.MINOR.PATCH`, volgens semantische versies:

| Verhoog | Wanneer | Voorbeeld |
| --- | --- | --- |
| PATCH | foutherstel, zelfde gedrag | 1.2.0 naar 1.2.1 |
| MINOR | nieuwe functie, bestaand gebruik blijft werken | 1.2.1 naar 1.3.0 |
| MAJOR | wijziging die bestaand gebruik breekt (parameter hernoemd) | 1.3.0 naar 2.0.0 |

Zet de versie in het script zelf en laat hem bij het starten in het log verschijnen. Markeer releases met een Git-tag, bijvoorbeeld `v1.3.0`.

```bash change
git tag -a v1.3.0 -m "Rotatie: parameter -Days toegevoegd"
git push origin v1.3.0
```

## Stap 2: changelog

Houd in de repository een `CHANGELOG.md` bij, nieuwste bovenaan, met vaste kopjes:

```text
# Changelog

## [1.3.0] - 2026-12-02
### Toegevoegd
- Parameter -Days voor de bewaartermijn.
### Gewijzigd
- Logbestand krijgt een datum in de naam.
### Opgelost
- Rotatie verwijderde ook bestanden buiten het naampatroon.

## [1.2.1] - 2026-11-10
### Opgelost
- Back-up faalde bij een spatie in het pad.
```

Gebruikelijke rubrieken zijn Toegevoegd, Gewijzigd, Verouderd, Verwijderd, Opgelost en Beveiliging. Noem gedrag dat anderen merken, geen interne refactor.

## Stap 3: ingebouwde documentatie

PowerShell kent comment-based help bovenaan het script:

```powershell
<#
.SYNOPSIS
Maakt een back-up en ruimt oude back-ups op.
.DESCRIPTION
Maakt een zip van de bronmap en verwijdert zip-bestanden ouder dan -Days dagen.
.PARAMETER Source
Bronmap.
.PARAMETER Days
Bewaartermijn in dagen. Standaard 14.
.EXAMPLE
.\Backup.ps1 -Source D:\Data -Days 30 -WhatIf
.NOTES
Versie 1.3.0. Eigenaar: team beheer.
#>
```

```powershell safe
Get-Help .\Backup.ps1 -Full
```

Voor Bash: een `usage()`-functie die bij `-h` of `--help` de uitleg, opties en voorbeelden toont, met als exitcode 0.

## Stap 4: eigenaar en inventaris

Houd een lijst van scripts bij, bijvoorbeeld in `README.md` of een wiki:

| Script | Doel | Eigenaar | Versie | Draait waar en hoe | Laatste review |
| --- | --- | --- | --- | --- | --- |
| Backup.ps1 | dagelijkse back-up | team beheer | 1.3.0 | srv-file01, Taakplanner 02:00 | 2026-12-02 |

Een script zonder eigenaar is een risico: bij een storing weet niemand wie het mag aanpassen.

## Stap 5: onderhoud en uitfasering

- Plan een periodieke review, bijvoorbeeld jaarlijks: nog nodig, nog veilig, nog juiste afhankelijkheden?
- Kondig het einde aan: markeer in het script en de changelog als `Verouderd`, noem de vervanger en een datum.
- Verwijder het script uit geplande taken en servers, bewaar de code in de geschiedenis, en werk de inventaris bij.

## Veelvoorkomende fouten

- De versie in de bestandsnaam (`backup_v2_def_nieuw.ps1`) in plaats van in versiebeheer.
- Een changelog die achterloopt, zodat hij niemand meer helpt.
- Scripts op servers handmatig aanpassen zonder terug te committen.
- Geen idee welke scripts nog draaien.

## Controle achteraf

Controleer op één server dat de versie in het log overeenkomt met de laatste tag, dat de changelog de laatste wijziging noemt en dat `Get-Help` of `--help` klopt met de parameters.

---
id: secrets-uit-scripts-houden-keuzehulp
title: Geheimen uit scripts houden: omgevingsvariabelen, bestanden, kluizen en Git-hooks vergeleken
category: automatisering
subcategory: Scriptkwaliteit
description: Keuzehulp voor het veilig aanleveren van wachtwoorden en tokens aan scripts: vergelijking van omgevingsvariabelen, rechtenbeperkte bestanden, credential stores en kluizen, plus een pre-commit-controle tegen per ongeluk committen.
kind: reference
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, Git]
tags: [secrets, geheimen, wachtwoord in script, omgevingsvariabele, environment variable, secretmanagement, get-secret, export-clixml, dpapi, keyvault, vault, ansible vault, pre-commit hook, git hook, gitleaks, token, api key, credentials, ps ax, /proc environ, bestandsrechten]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-secrets-credentials, ansible-vault-geheimen-beheren, git-geheim-gecommit-verhelpen-historie-opschonen, gelekte-api-sleutel-incidentprocedure, linux-process-environment-secret-exposure, script-injectie-en-geheimen-reviewchecklist]
rights: Afhankelijk van de gekozen opslag
status: practice
source: Microsoft Learn - SecretManagement | https://learn.microsoft.com/en-us/powershell/utility-modules/secretmanagement/overview | official | niet live gecontroleerd
source: Git documentatie - githooks | https://git-scm.com/docs/githooks | official | niet live gecontroleerd
---
## Doel

Een script heeft vaak een wachtwoord of token nodig. De vraag is niet of je het geheim nodig hebt, maar waar het staat en wie het kan lezen. Dit artikel zet de opties naast elkaar en geeft een eenvoudige controle om te voorkomen dat een geheim in Git belandt.

## Wanneer gebruik je dit?

- Je schrijft een script dat inlogt bij een dienst of database.
- Je beoordeelt een script dat een wachtwoord in de code heeft.

## Wat nooit moet

- Geheimen in de scripttekst of in een voorbeeld dat je deelt.
- Geheimen als commandoregelargument: ze zijn zichtbaar voor andere gebruikers in de lijst met processen en komen in shellgeschiedenis en logs terecht.
- Geheimen in logbestanden, foutmeldingen of tickets.

## Vergelijking

| Optie | Voordelen | Nadelen en risico's | Geschikt voor |
| --- | --- | --- | --- |
| Omgevingsvariabele | eenvoudig, buiten de code | zichtbaar voor het proces en vaak voor beheerders en kindprocessen; kan in dumps en logs belanden | CI/CD, containers, korte taken |
| Bestand met beperkte rechten (600 of ACL) | eenvoudig, overleeft herstart | leesbaar voor de eigenaar en admins; versleuteling ontbreekt; risico bij back-ups | server-naar-server taken met een eigen serviceaccount |
| `Export-Clixml` op Windows | versleuteld met DPAPI voor die gebruiker op die machine | alleen herbruikbaar door dezelfde gebruiker op dezelfde computer | geplande taak onder een eigen account |
| PowerShell SecretManagement | scheidt script en opslag, werkt met verschillende kluizen | extra modules en een kluis nodig | teams met PowerShell-scripts |
| Kluis of secrets-dienst (Key Vault, HashiCorp Vault en dergelijke) | centraal, auditbaar, roteerbaar, tijdelijke toegang | meer inrichting, afhankelijk van bereikbaarheid | productie en meerdere teams |
| Ansible Vault | geheimen versleuteld in de repository | de vault-sleutel moet ook veilig staan | Ansible-projecten |
| CI-secrets (GitHub Actions secrets) | niet in de repository, maskering in logs | alleen binnen de pijplijn beschikbaar | pijplijnen |

Een eenvoudige regel: hoe meer systemen en mensen erbij betrokken zijn, hoe meer je naar een centrale kluis moet.

## Voorbeelden

Omgevingsvariabele lezen met een duidelijke fout als hij ontbreekt:

```bash safe
: "${API_TOKEN:?API_TOKEN is niet gezet}"
curl -fsS -H "Authorization: Bearer $API_TOKEN" https://api.example.nl/v1/status
```

```powershell safe
if (-not $env:API_TOKEN) { throw 'API_TOKEN is niet gezet' }
Invoke-RestMethod -Uri 'https://api.example.nl/v1/status' -Headers @{ Authorization = "Bearer $env:API_TOKEN" }
```

Een geheim opslaan met DPAPI (alleen leesbaar voor dezelfde gebruiker op dezelfde computer):

```powershell change
Get-Credential | Export-Clixml -Path "$env:USERPROFILE\svc-api.cred"
```

```powershell safe
$cred = Import-Clixml -Path "$env:USERPROFILE\svc-api.cred"
```

Bestandsrechten voor een geheimbestand op Linux:

```bash change
install -m 600 /dev/null /etc/beheer/api.token
chown beheer:beheer /etc/beheer/api.token
```

## Per ongeluk committen voorkomen

Een eenvoudige pre-commit-hook controleert de toegevoegde regels. Opslaan als `.git/hooks/pre-commit` en uitvoerbaar maken. Dit is een grove controle, geen volledige oplossing.

```bash change
#!/usr/bin/env bash
if git diff --cached -U0 | grep -Ein '^\+.*(password|passwd|secret|token|api[_-]?key)[[:space:]]*[=:][[:space:]]*[^[:space:]]{6,}'; then
  echo "Mogelijk geheim in de wijziging. Commit afgebroken." >&2
  exit 1
fi
```

Hooks in `.git/hooks` worden niet met de repository gedeeld. Wil je een hook voor het hele team, zet hem dan in een map in de repository en wijs ernaar met `git config core.hooksPath`. Er bestaan ook gespecialiseerde scanners (zoals gitleaks) die veel meer patronen kennen; kies er een in overleg met je team en controleer de actuele opties in de documentatie van de tool.

Een hook kan worden overgeslagen (`git commit --no-verify`), dus herhaal de controle ook in de pijplijn.

## Veelvoorkomende fouten

- Een geheim in `.env` committen omdat `.gitignore` ontbrak.
- Een omgevingsvariabele loggen met `env` of `Get-ChildItem Env:` in een foutrapport.
- Een geheim hergebruiken in alle scripts, zodat een lek alles raakt. Gebruik per script een eigen account met minimale rechten.
- Geen rotatieplan: een geheim dat nooit wijzigt, is langer bruikbaar voor een aanvaller.

## Controle achteraf

Zoek in de repository en de logs naar het geheim (`git log -S`), controleer de rechten op geheimbestanden, en test dat het script een duidelijke fout geeft als het geheim ontbreekt.

---
id: oefening-service-monitor-met-alert
title: Oefenopdracht: service-monitor met alert maar zonder alertspam (PowerShell en Bash)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: controleer een lijst services, probeer optioneel te herstarten, stuur een melding naar een webhook alleen bij een nieuwe storing, en geef een bruikbare exitcode. Met testaanpak en beoordelingscriteria.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, systemd, webhook]
tags: [oefenopdracht, oefening, examen, service monitor, monitoring, alert, webhook, get-service, systemctl is-active, statebestand, alertspam, exitcode, herstart, invoke-restmethod, curl, exercise, service check, melding, notificatie]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-service-controle, bash-systeem-healthcheck-script-schijf-geheugen-load, bash-logfunctie-syslog-mail-alert-bij-fout, webhooks-event-driven-automatisering, monitoring-alerts-ontwerpen-ruis]
rights: Rechten om services te lezen; herstarten vraagt beheerder of root
status: practice
source: Microsoft Learn - Get-Service | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-service | official | niet live gecontroleerd
source: freedesktop.org - systemctl | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | official | niet live gecontroleerd
---
## Doel

Een monitorscript dat bij elke run een melding stuurt voor dezelfde storing, is binnen een dag genegeerd. In deze opdracht bouw je een controle die alleen alarmeert wanneer een service nieuw uitvalt, en die een eenduidige exitcode geeft.

## Wanneer gebruik je dit?

- Je oefent een klassieke beheeropdracht: controleren, herstellen, melden, loggen.
- Je wilt een patroon voor elke controle met een alert, inclusief geheugen over eerdere runs.

## De opdracht

Schrijf een script dat:

1. Een of meer servicenamen als parameter krijgt.
2. Per service de status bepaalt en een logregel schrijft.
3. Optioneel (schakelaar) een gestopte service probeert te herstarten en daarna opnieuw controleert.
4. Een melding naar een webhook stuurt als een service nieuw uitvalt, niet bij elke run.
5. De webhook-URL uit een omgevingsvariabele leest, niet uit de code.
6. Exitcode 0 geeft als alles draait, 1 als minstens een service uit is, 2 bij onbekende service of verkeerd gebruik.

## Uitwerking PowerShell

Opslaan als `Test-Services.ps1`.

```powershell change
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string[]]$Service,
    [string]$StatePath = (Join-Path $env:TEMP 'service-monitor.state'),
    [switch]$Restart
)

function Send-Alert([string]$Text) {
    if (-not $env:ALERT_WEBHOOK) { Write-Warning 'ALERT_WEBHOOK niet gezet, alert overgeslagen'; return }
    try {
        Invoke-RestMethod -Uri $env:ALERT_WEBHOOK -Method Post -ContentType 'application/json' `
            -Body (@{ text = $Text } | ConvertTo-Json) -TimeoutSec 10 | Out-Null
    } catch { Write-Warning "Alert mislukt: $($_.Exception.Message)" }
}

$eerderDown = if (Test-Path $StatePath) { @(Get-Content $StatePath) } else { @() }
$nuDown = @()
$exit = 0

foreach ($naam in $Service) {
    $svc = Get-Service -Name $naam -ErrorAction SilentlyContinue
    if (-not $svc) { Write-Warning "Onbekende service: $naam"; $exit = [Math]::Max($exit, 2); continue }
    if ($svc.Status -ne 'Running' -and $Restart) {
        Start-Service -Name $naam -ErrorAction SilentlyContinue
        $svc.Refresh()
    }
    if ($svc.Status -eq 'Running') {
        "$(Get-Date -Format s) OK   $naam"
    } else {
        "$(Get-Date -Format s) DOWN $naam"
        $nuDown += $naam
        if ($naam -notin $eerderDown) { Send-Alert "Service $naam is gestopt op $env:COMPUTERNAME" }
        $exit = [Math]::Max($exit, 1)
    }
}
Set-Content -Path $StatePath -Value $nuDown
exit $exit
```

Alleen `-Restart` herstart iets; zonder die schakelaar leest het script alleen. Het herstellen zelf vraagt een verhoogde prompt.

## Uitwerking Bash

Opslaan als `service-monitor.sh`.

```bash change
#!/usr/bin/env bash
set -uo pipefail
[[ $# -gt 0 ]] || { echo "gebruik: $0 dienst [dienst...]" >&2; exit 2; }
state="${STATE:-/var/tmp/service-monitor.state}"
touch "$state"

alert() {
  [[ -n "${ALERT_WEBHOOK:-}" ]] || { echo "geen ALERT_WEBHOOK, alert overgeslagen" >&2; return; }
  curl -fsS --max-time 10 -X POST -H 'Content-Type: application/json' \
    -d "{\"text\":\"$1\"}" "$ALERT_WEBHOOK" >/dev/null || echo "alert mislukt" >&2
}

exit_code=0
for s in "$@"; do
  if ! systemctl cat "$s" >/dev/null 2>&1; then
    echo "$(date -Is) ONBEKEND $s" >&2; exit_code=2; continue
  fi
  if [[ "${RESTART:-0}" == 1 ]] && ! systemctl is-active --quiet "$s"; then
    systemctl restart "$s" || true
  fi
  if systemctl is-active --quiet "$s"; then
    echo "$(date -Is) OK   $s"
    grep -vxF "$s" "$state" > "$state.tmp" || true
    mv "$state.tmp" "$state"
  else
    echo "$(date -Is) DOWN $s"
    if ! grep -qxF "$s" "$state"; then
      echo "$s" >> "$state"
      alert "Service $s is gestopt op $(hostname)"
    fi
    [[ $exit_code -eq 2 ]] || exit_code=1
  fi
done
exit "$exit_code"
```

Aanroep:

```bash safe
./service-monitor.sh ssh cron
```

Met herstel (vraagt root):

```bash change admin
sudo RESTART=1 ./service-monitor.sh nginx
```

## Testaanpak

1. Test op een testmachine met een onschuldige service, nooit eerst op productie.
2. Alles draait: exitcode 0, geen alert.
3. Stop de testservice: eerste run geeft DOWN, een alert en exitcode 1. De tweede run geeft DOWN maar geen tweede alert.
4. Start de service weer: OK, het statebestand is leeg of mist de service.
5. Geef een niet-bestaande naam: exitcode 2.
6. Haal de variabele `ALERT_WEBHOOK` weg: het script waarschuwt maar crasht niet.
7. Test de webhook tegen een testkanaal of een lokale testontvanger, niet tegen het echte alarmkanaal.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Alertgedrag | Een alert per storing, geen herhaling | Alert bij elke run |
| Geheugen | State overleeft runs en wordt opgeschoond na herstel | Geen state of nooit opgeschoond |
| Exitcodes | 0, 1 en 2 conform opdracht | Altijd 0 |
| Geheimen | Webhook uit de omgeving | URL in het script |
| Robuustheid | Ontbrekende webhook of onbekende service stopt het script niet | Crasht bij een fout |
| Veiligheid | Herstarten alleen op verzoek | Herstart altijd, zonder keuze |

## Risico's

- Automatisch herstarten kan een crashende service in een lus zetten. Begrens het aantal pogingen of laat het herstarten weg.
- Een webhook-URL is een geheim: wie hem kent, kan berichten plaatsen.
- Als het script zelf niet draait, komt er ook geen alert. Controleer de planning zelf ook.

## Veelvoorkomende fouten

- Het statebestand schrijft naar een map waar de planner geen rechten heeft.
- JSON bouwen door tekst aan elkaar te plakken met onbetrouwbare waarden.
- Alert bij elke run omdat de state niet wordt gelezen.

## Controle achteraf

Zet het script in een geplande taak of cron, laat het een dag draaien met een gecontroleerde storing en tel de ontvangen meldingen: precies een per storing.

---
id: oefening-inventaris-naar-csv
title: Oefenopdracht: systeeminventaris naar CSV exporteren voor een of meer computers (PowerShell en Bash)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: hardware en OS van computers verzamelen en als CSV wegschrijven, met foutafhandeling per computer, een vaste kolomvolgorde en beoordelingscriteria, in PowerShell en Bash.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, CIM, Bash, CSV]
tags: [oefenopdracht, oefening, examen, inventaris, csv export, get-ciminstance, win32_operatingsystem, win32_computersystem, win32_bios, export-csv, os-release, free, df, uptime, hardware inventaris, asset, exercise, computer inventarisatie, per computer foutafhandeling]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-cim-wmi-systeeminventaris, linux-os-release-hostinventaris, powershell-pscustomobject-rapporten-bouwen, csv-parsen-problemen-delimiter-encoding-bom]
rights: Leesrechten op de doelcomputers; voor remote CIM beheerrechten en WinRM
status: practice
source: Microsoft Learn - Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | official | niet live gecontroleerd
source: man7.org - os-release(5) | https://man7.org/linux/man-pages/man5/os-release.5.html | official | niet live gecontroleerd
---
## Doel

Je bouwt een inventarisatiescript dat per computer een regel CSV oplevert: naam, fabrikant, model, geheugen, besturingssysteem, laatste opstart en vrije schijfruimte. Het draait door als een computer niet bereikbaar is, en legt dat in de uitvoer vast.

## Wanneer gebruik je dit?

- Je oefent objecten bouwen, fouten per item afvangen en een nette export maken.
- Je moet snel een overzicht maken voor een migratie of audit.

## De opdracht

Schrijf een script dat:

1. Een lijst computernamen als parameter krijgt (standaard de eigen computer).
2. Per computer naam, fabrikant, model, RAM in GB, OS en versie, laatste opstart en vrije ruimte van de systeemschijf in GB verzamelt.
3. Een onbereikbare computer niet laat crashen maar als regel met status `Fout` en de foutmelding opneemt.
4. De resultaten naar een CSV schrijft met `;` als scheidingsteken en UTF-8.
5. Een vaste kolomvolgorde gebruikt.

## Uitwerking PowerShell

Opslaan als `Get-Inventaris.ps1`.

```powershell safe
[CmdletBinding()]
param(
    [string[]]$ComputerName = $env:COMPUTERNAME,
    [string]$Path = '.\inventaris.csv'
)

$resultaat = foreach ($pc in $ComputerName) {
    try {
        $cs  = Get-CimInstance -ClassName Win32_ComputerSystem  -ComputerName $pc -ErrorAction Stop
        $os  = Get-CimInstance -ClassName Win32_OperatingSystem -ComputerName $pc -ErrorAction Stop
        $bios = Get-CimInstance -ClassName Win32_BIOS            -ComputerName $pc -ErrorAction Stop
        $c   = Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DeviceID='$($os.SystemDrive)'" -ComputerName $pc -ErrorAction Stop
        [pscustomobject][ordered]@{
            Computer     = $cs.Name
            Fabrikant    = $cs.Manufacturer
            Model        = $cs.Model
            Serienummer  = $bios.SerialNumber
            RAM_GB       = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
            OS           = $os.Caption
            Versie       = $os.Version
            LaatsteBoot  = $os.LastBootUpTime.ToString('yyyy-MM-dd HH:mm')
            VrijSchijf_GB = [math]::Round($c.FreeSpace / 1GB, 1)
            Status       = 'OK'
            Opmerking    = ''
        }
    } catch {
        [pscustomobject][ordered]@{
            Computer = $pc; Fabrikant = ''; Model = ''; Serienummer = ''; RAM_GB = ''
            OS = ''; Versie = ''; LaatsteBoot = ''; VrijSchijf_GB = ''
            Status = 'Fout'; Opmerking = $_.Exception.Message
        }
    }
}
$resultaat | Export-Csv -Path $Path -Delimiter ';' -NoTypeInformation -Encoding UTF8
$resultaat | Format-Table Computer, OS, RAM_GB, VrijSchijf_GB, Status -AutoSize
```

Het script leest alleen. Het bestand `inventaris.csv` wordt wel aangemaakt of overschreven. Sommige velden, zoals het serienummer, kunnen op virtuele machines een standaardwaarde bevatten. `$os.SystemDrive` geeft de schijf waarop Windows staat, bijvoorbeeld `C:`.

## Uitwerking Bash (Linux, eigen machine)

Opslaan als `inventaris.sh`. Dit verzamelt van de lokale machine; voor meerdere machines draai je het via SSH of een beheertool.

```bash safe
#!/usr/bin/env bash
set -euo pipefail
uit="${1:-inventaris.csv}"

host=$(hostname)
os=$(. /etc/os-release && echo "$PRETTY_NAME")
kernel=$(uname -r)
cpu=$(nproc)
ram_mb=$(free -m | awk '/^Mem:/ {print $2}')
vrij_gb=$(df -P / | awk 'NR==2 {printf "%.1f", $4/1024/1024}')
boot=$(uptime -s)

[[ -f "$uit" ]] || echo "Computer;OS;Kernel;CPU;RAM_MB;VrijRoot_GB;LaatsteBoot" > "$uit"
printf '"%s";"%s";"%s";%s;%s;%s;"%s"\n' "$host" "$os" "$kernel" "$cpu" "$ram_mb" "$vrij_gb" "$boot" >> "$uit"
cat "$uit"
```

Een serienummer staat in `/sys/class/dmi/id/product_serial`, maar is meestal alleen als root leesbaar en ontbreekt op veel VM's, daarom staat het niet in de basisopdracht.

## Testaanpak

1. Draai eerst op de eigen computer en open de CSV in Excel en in een teksteditor.
2. Voeg een niet-bestaande naam toe (`ONBEKEND01`): er moet een regel met `Fout` komen, het script gaat door.
3. Controleer de kolomvolgorde en het scheidingsteken (`;`) in de bestandstekst.
4. Vergelijk een waarde met de werkelijkheid (Taakbeheer of `free -m`).
5. Draai het Bash-script twee keer: er komen twee regels bij, de koptekst staat maar een keer.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Foutafhandeling | Fout per computer opgevangen en vastgelegd | Script stopt bij de eerste fout |
| Uitvoer | Vaste kolommen, een regel per computer | Wisselende kolommen of tekst op het scherm |
| Eenheden | Duidelijke eenheden in kolomnamen (GB, MB) | Eenheid onbekend |
| Scheidingsteken en encoding | Bewust gekozen en getest in Excel | Standaard, rare tekens |
| Alleen lezen | Verzamelt zonder iets te wijzigen op de doelen | Wijzigt systemen |

## Risico's

- Remote CIM vraagt rechten en open WinRM-poorten; geef daarvoor geen onnodig brede rechten.
- Een inventarisbestand bevat serienummers en versies, en is dus gevoelig voor aanvallers. Bewaar het met beperkte toegang.

## Veelvoorkomende fouten

- Geheugen delen door `1000` in plaats van `1GB`.
- Datums als tekst in landspecifiek formaat.
- Het CSV-bestand elke keer aanvullen zonder koptekstcontrole.

## Controle achteraf

Het aantal regels in de CSV is gelijk aan het aantal computers plus de koptekst, en elke fout staat met reden in de kolom `Opmerking`.

---
id: oefening-bestanden-veilig-opruimen
title: Oefenopdracht: oude bestanden veilig opruimen met dry-run en vangrails (PowerShell en Bash)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking voor een opruimscript met beveiligingen: pad- en patroonvalidatie, standaard een dry-run, bestandsleeftijd, geen symlinks of junctions volgen, logging en beoordelingscriteria.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Bash, find]
tags: [oefenopdracht, oefening, examen, opschonen, cleanup, bestanden verwijderen, remove-item, find -delete, dry-run, whatif, vangrails, guardrails, symlink, junction, bestandsleeftijd, mtime, logging, exercise, veilig verwijderen, rm -rf risico]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-oude-bestanden-opruimen-whatif, powershell-shouldprocess-wijzigingen-veilig-uitvoeren, datum-en-tijd-in-scripts-iso-8601-tijdzones, oefening-back-up-met-rotatie]
rights: Schrijfrechten op de doelmap
status: practice
source: Microsoft Learn - Remove-Item | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/remove-item | official | niet live gecontroleerd
source: GNU findutils handleiding | https://www.gnu.org/software/findutils/manual/html_mono/find.html | official | niet live gecontroleerd
---
## Doel

Verwijderen is het gevaarlijkste dat een script doet. In deze opdracht bouw je een opruimscript met bewuste vangrails: het doet standaard niets, weigert gevaarlijke paden en toont wat het zou verwijderen.

## Wanneer gebruik je dit?

- Je oefent veilig verwijderen volgens een schema, zoals logs ouder dan 30 dagen.
- Je wilt een patroon dat je kunt verdedigen bij een review.

## De opdracht

Schrijf een script dat:

1. Een map, een bestandspatroon en een aantal dagen als parameter krijgt, alle drie verplicht.
2. Weigert te draaien op een te algemeen pad (een stationsroot of een hoofdmap zoals `/`, `/home`, `C:\`).
3. Alleen gewone bestanden in die map (niet recursief) verwijdert die ouder zijn dan het aantal dagen en dat patroon hebben.
4. Standaard alleen toont wat zou worden verwijderd (dry-run). Pas met een expliciete schakelaar echt verwijderen.
5. Per bestand een logregel schrijft en eindigt met een samenvatting.

## Uitwerking PowerShell

Opslaan als `Remove-OudeBestanden.ps1`. `SupportsShouldProcess` levert `-WhatIf` en `-Confirm`. Het script verwijdert pas echt met `-Execute`.

```powershell danger
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string]$Path,
    [Parameter(Mandatory)][string]$Filter,
    [Parameter(Mandatory)][ValidateRange(1, 3650)][int]$Days,
    [switch]$Execute
)
$map = (Resolve-Path -LiteralPath $Path -ErrorAction Stop).Path.TrimEnd('\')
if ($map.Length -le 3 -or $map -match '^[A-Za-z]:$') { throw "Pad te algemeen: $map" }
if ($Filter -in '*', '*.*') { throw 'Patroon te breed. Gebruik bijvoorbeeld *.log' }

$grens = (Get-Date).AddDays(-$Days)
$kandidaten = Get-ChildItem -LiteralPath $map -Filter $Filter -File |
    Where-Object { $_.LastWriteTime -lt $grens -and -not $_.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint) }

$n = 0
foreach ($f in $kandidaten) {
    if ($Execute -and $PSCmdlet.ShouldProcess($f.FullName, 'Verwijderen')) {
        Remove-Item -LiteralPath $f.FullName -ErrorAction Stop
        "$(Get-Date -Format s) VERWIJDERD $($f.FullName)"
    } else {
        "$(Get-Date -Format s) ZOU VERWIJDEREN $($f.FullName) ($($f.LastWriteTime.ToString('yyyy-MM-dd')))"
    }
    $n++
}
"Totaal: $n bestand(en), uitvoeren: $([bool]$Execute)"
```

Eerst droog draaien (er gebeurt niets):

```powershell safe
.\Remove-OudeBestanden.ps1 -Path D:\Logs\App -Filter '*.log' -Days 30
```

Pas daarna met `-Execute`, en eventueel met `-Confirm` per bestand:

```powershell danger
.\Remove-OudeBestanden.ps1 -Path D:\Logs\App -Filter '*.log' -Days 30 -Execute
```

## Uitwerking Bash

Opslaan als `opruimen.sh`. Zonder `--execute` is het een dry-run.

```bash danger
#!/usr/bin/env bash
set -euo pipefail
dir="${1:?gebruik: $0 map patroon dagen [--execute]}"
pat="${2:?patroon ontbreekt}"
dagen="${3:?aantal dagen ontbreekt}"
modus="${4:-}"

[[ "$dagen" =~ ^[0-9]+$ ]] || { echo "dagen moet een getal zijn" >&2; exit 2; }
dir=$(realpath -- "$dir")
[[ -d "$dir" ]] || { echo "geen map: $dir" >&2; exit 2; }
# minimaal twee niveaus diep, dus geen / of /home
[[ "$dir" =~ ^/[^/]+/[^/]+ ]] || { echo "pad te algemeen: $dir" >&2; exit 2; }
[[ "$pat" != "*" ]] || { echo "patroon te breed" >&2; exit 2; }

if [[ "$modus" == "--execute" ]]; then
  find "$dir" -maxdepth 1 -type f -name "$pat" -mtime +"$dagen" -print -delete
else
  echo "DRY-RUN, niets wordt verwijderd:"
  find "$dir" -maxdepth 1 -type f -name "$pat" -mtime +"$dagen" -print
fi
```

`-type f` sluit mappen en symbolische links uit, `-maxdepth 1` voorkomt recursie. `-mtime +30` betekent meer dan 30 volle dagen oud. Het patroon staat in aanhalingstekens, zodat de shell het niet eerst uitbreidt.

```bash safe
./opruimen.sh /var/log/app '*.log' 30
```

```bash danger
./opruimen.sh /var/log/app '*.log' 30 --execute
```

## Testaanpak

1. Maak een testmap met bestanden van verschillende leeftijd. Zet de datum van een testbestand terug: `touch -d '40 days ago' oud.log` (Linux) of stel `LastWriteTime` in met PowerShell.
2. Draai de dry-run: alleen `oud.log` staat in de lijst.
3. Draai met een gevaarlijk pad (`/`, `C:\`) en met `*`: het script weigert.
4. Draai echt en controleer dat alleen de bedoelde bestanden weg zijn, en dat een nieuw bestand en een bestand met ander patroon zijn gebleven.
5. Zet een symbolische link of junction in de map: die mag niet worden gevolgd of verwijderd.
6. Test met een spatie in de mapnaam.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Standaardgedrag | Dry-run, verwijderen alleen op verzoek | Verwijdert direct |
| Padbeveiliging | Weigert wortels en te brede patronen | Elk pad is toegestaan |
| Scope | Alleen bestanden, geen recursie, geen links | Hele boom, mappen en links |
| Logging | Elk bestand en een totaal | Geen overzicht |
| Invoercontrole | Dagen is een getal, pad bestaat | Lege variabele kan een pad raken |
| Testbewijs | Gedocumenteerde test met randgevallen | Alleen "werkt bij mij" |

## Risico's

- Een lege of verkeerde variabele in een pad (`rm -rf "$dir/"`) kan een bovenliggende map raken. Vandaar de controles.
- Symbolische links en junctions kunnen naar een andere plek wijzen.
- Verwijderen is onomkeerbaar zonder back-up. Combineer met een back-up of een prullenmapstrategie.
- Op een gedeelde map kunnen bestanden in gebruik of van anderen zijn.

## Veelvoorkomende fouten

- `-mtime` en `LastWriteTime` verwarren met de aanmaakdatum.
- Het patroon `*` toestaan.
- Een back-upstap vergeten voor kritieke gegevens.
- Alleen testen met een geldige map.

## Controle achteraf

Vergelijk het aantal verwijderde bestanden met de dry-run-lijst van daarvoor, en controleer dat de toepassing die de map gebruikt normaal blijft werken.

---
id: oefening-wachtwoord-expiry-rapport
title: Oefenopdracht: wachtwoord-expiry-rapport voor AD-accounts en lokale Linux-gebruikers
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: een rapport van accounts waarvan het wachtwoord binnen N dagen verloopt, met Active Directory in PowerShell en chage in Bash, inclusief randgevallen, testaanpak en beoordelingscriteria.
kind: template
platform: Windows Server (AD), Linux
difficulty: gemiddeld
tech: [PowerShell, Active Directory, Bash, chage]
tags: [oefenopdracht, oefening, examen, wachtwoord verloopt, password expiry, get-aduser, msDS-UserPasswordExpiryTimeComputed, passwordneverexpires, passwordlastset, chage -l, rapport, csv, fine-grained password policy, verlopen accounts, exercise, wachtwoord verloop rapport]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-ad-rapportage-script, ad-laatste-logon-lastlogondate-lastlogontimestamp, linux-ops-account-expiry-exception, powershell-pscustomobject-rapporten-bouwen, datum-en-tijd-in-scripts-iso-8601-tijdzones]
rights: Leesrechten in AD en de module ActiveDirectory (RSAT); root voor chage -l van andere gebruikers
status: practice
source: Microsoft Learn - Get-ADUser | https://learn.microsoft.com/en-us/powershell/module/activedirectory/get-aduser | official | niet live gecontroleerd
source: man7.org - chage(1) | https://man7.org/linux/man-pages/man1/chage.1.html | official | niet live gecontroleerd
---
## Doel

Een gebruiker die onverwacht geblokkeerd wordt omdat het wachtwoord is verlopen, belt de servicedesk. Dit rapport laat zien welke accounts binnenkort verlopen, zodat je ze kunt informeren. Je gebruikt de systeemzelf als bron van de verloopdatum, in plaats van zelf te rekenen met een beleid.

## Wanneer gebruik je dit?

- Je oefent het combineren van een bron, een berekening en een rapport.
- Je wilt weten hoe je omgaat met uitzonderingen zoals accounts met een wachtwoord dat nooit verloopt.

## De opdracht

Schrijf een script dat:

1. Het aantal dagen (`-Dagen`, standaard 14) als parameter krijgt.
2. Alle actieve accounts onderzoekt, behalve accounts waarvan het wachtwoord nooit verloopt.
3. Per account naam, accountnaam, laatste wachtwoordwijziging, verloopdatum en het aantal dagen tot verloop vastlegt.
4. Alleen accounts opneemt die binnen het opgegeven aantal dagen verlopen, en reeds verlopen accounts apart markeert.
5. Het resultaat sorteert op verloopdatum en naar CSV schrijft.
6. Alleen leest: er wordt niets gewijzigd en geen mail verstuurd.

## Uitwerking PowerShell (Active Directory)

De verloopdatum staat in het berekende attribuut `msDS-UserPasswordExpiryTimeComputed`. Dat houdt rekening met het domeinbeleid en met fine-grained password policies, daarom is het betrouwbaarder dan zelf rekenen met `PasswordLastSet`.

```powershell safe
[CmdletBinding()]
param(
    [int]$Dagen = 14,
    [string]$Path = '.\wachtwoord-expiry.csv'
)
Import-Module ActiveDirectory

$nu = Get-Date
$gebruikers = Get-ADUser -Filter 'Enabled -eq $true -and PasswordNeverExpires -eq $false' `
    -Properties PasswordLastSet, 'msDS-UserPasswordExpiryTimeComputed'

$rapport = foreach ($u in $gebruikers) {
    $raw = $u.'msDS-UserPasswordExpiryTimeComputed'
    if (-not $raw -or $raw -eq [int64]::MaxValue) { continue }
    $verloopt = [datetime]::FromFileTime($raw)
    $resterend = [math]::Floor(($verloopt - $nu).TotalDays)
    if ($resterend -le $Dagen) {
        [pscustomobject]@{
            Naam          = $u.Name
            Account       = $u.SamAccountName
            LaatsteWijziging = $u.PasswordLastSet
            Verloopt      = $verloopt.ToString('yyyy-MM-dd')
            DagenResterend = $resterend
            Status        = if ($resterend -lt 0) { 'Verlopen' } else { 'Binnenkort' }
        }
    }
}
$rapport | Sort-Object Verloopt | Export-Csv -Path $Path -Delimiter ';' -NoTypeInformation -Encoding UTF8
$rapport | Sort-Object Verloopt | Format-Table -AutoSize
```

Accounts die nooit een wachtwoord hebben ingesteld of waarbij de waarde `0` is, kunnen een vreemde datum geven. Het script slaat lege en maximale waarden over; controleer in een testomgeving hoe jouw domein deze gevallen toont.

## Uitwerking Bash (lokale Linux-gebruikers)

Op Linux is het uitgangspunt `chage -l`. Dit rapport gaat over lokale accounts met een uid vanaf 1000. Voor accounts in een centrale directory gebruik je de tool van die directory.

```bash safe
#!/usr/bin/env bash
set -uo pipefail
dagen="${1:-14}"
nu=$(date +%s)
echo "gebruiker;verloopt;dagen_resterend"
getent passwd | awk -F: '$3 >= 1000 && $3 < 60000 {print $1}' | while read -r u; do
  exp=$(chage -l "$u" 2>/dev/null | awk -F': ' '/^Password expires/ {print $2}')
  [[ -n "$exp" && "$exp" != "never" ]] || continue
  ts=$(date -d "$exp" +%s 2>/dev/null) || continue
  rest=$(( (ts - nu) / 86400 ))
  if (( rest <= dagen )); then
    echo "$u;$(date -d "@$ts" +%F);$rest"
  fi
done | sort -t';' -k2
```

`chage -l` voor andere gebruikers vraagt root. Aanroep:

```bash safe
sudo ./wachtwoord-expiry.sh 14
```

De regel `Password expires` toont `never` voor accounts zonder verloop; die worden overgeslagen. De taalinstelling van het systeem beinvloedt de tekst van de uitvoer. Draai het script met `LC_ALL=C` als de uitvoer in een andere taal komt.

## Testaanpak

1. Maak in een testdomein of testmachine accounts met verschillend verloop: over 3 dagen, over 30 dagen, al verlopen, nooit verlopend.
2. Draai het rapport met 14 dagen: alleen het account van 3 dagen en het verlopen account horen erin.
3. Controleer dat het account met `PasswordNeverExpires` ontbreekt.
4. Vergelijk een verloopdatum met wat de tool zelf toont (`net user /domain` of `chage -l`).
5. Test met een lege uitkomst: het script moet geen fout geven en een leeg rapport maken.
6. Controleer de CSV in Excel en de datumnotatie.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Bron van de datum | Systeemattribuut, houdt rekening met beleid | Eigen rekensom met een vast aantal dagen |
| Uitzonderingen | Nooit-verlopen en uitgeschakeld afgehandeld | Fouten of valse treffers |
| Rapportage | Gesorteerd, vaste kolommen, CSV | Alleen scherm, ongesorteerd |
| Alleen lezen | Geen wijzigingen of mails | Wijzigt accounts |
| Privacy | Rapport beperkt tot wie het nodig heeft | Rapport open op een share |
| Testen | Randgevallen getest | Alleen een testaccount |

## Risico's

- Het rapport bevat accountnamen. Bewaar en deel het beperkt.
- Meldingen naar gebruikers versturen is een aparte stap met eigen risico's (valse phishing-indruk). Laat het rapport eerst door een beheerder beoordelen.
- Een fout in de berekening geeft valse zekerheid: iemand denkt veilig te zijn en wordt toch geblokkeerd.

## Veelvoorkomende fouten

- `PasswordLastSet` plus een vast aantal dagen gebruiken en fine-grained policies missen.
- Accounts die al zijn uitgeschakeld meenemen.
- `FromFileTime` met een waarde die geen datum is.
- Tijdzone- en taalafhankelijke uitvoer van `chage` niet afvangen.

## Controle achteraf

Steekproef: neem drie accounts uit het rapport en controleer de verloopdatum handmatig in de beheertool.

---
id: oefening-api-data-naar-rapport
title: Oefenopdracht: REST-API-data ophalen en omzetten naar een CSV-rapport (PowerShell en Python)
category: automatisering
subcategory: Oefenopdrachten scripting
description: Oefenopdracht met uitwerking: JSON uit een REST-API ophalen met token uit de omgeving, time-out en beperkte herhaling, valideren, samenvatten en als CSV schrijven. Te testen met een lokale testserver.
kind: template
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Python, REST, JSON, CSV]
tags: [oefenopdracht, oefening, examen, rest api, invoke-restmethod, requests, json naar csv, token, bearer, time-out, retry, statuscode, 429, rapport, python http.server, mock api, exercise, api rapportage, validatie]
wp: [B1-K1-W3, B1-K2-W2]
related: [powershell-rest-json, python-venv-pip-requests-json, api-paginering-beheerintegraties, python-http-retries-timeouts, http-statuscodes-rest]
rights: Leestoegang tot de API met een token
status: practice
source: Python documentatie - http.server | https://docs.python.org/3/library/http.server.html | official | niet live gecontroleerd
source: Requests documentatie | https://requests.readthedocs.io/ | official | niet live gecontroleerd
---
## Doel

Veel beheertaken beginnen met data uit een API: servers, tickets, licenties. Je bouwt een script dat die data betrouwbaar ophaalt, controleert en omzet in een rapport dat een mens of een ander systeem kan gebruiken.

## Wanneer gebruik je dit?

- Je oefent API-aanroepen met authenticatie, fouten en vertraging.
- Je wilt een patroon voor "ophalen, valideren, wegschrijven, melden".

## De opdracht

De API geeft JSON van deze vorm:

```json
{
  "servers": [
    { "naam": "web01", "status": "ok", "cpu_pct": 23.5 },
    { "naam": "db01", "status": "warning", "cpu_pct": 81.0 },
    { "naam": "app01", "status": "critical", "cpu_pct": 97.2 }
  ]
}
```

Schrijf een script dat:

1. De URL uit een omgevingsvariabele `API_URL` leest, en een optioneel token uit `API_TOKEN`.
2. Een time-out van 10 seconden gebruikt en bij tijdelijke fouten (time-out, 429, 5xx) maximaal 3 keer opnieuw probeert met oplopende wachttijd.
3. Bij een permanente fout (401, 404) niet opnieuw probeert maar stopt met een duidelijke melding.
4. Controleert dat `servers` een lijst is en dat elk item `naam` en `status` heeft.
5. Een CSV schrijft (`;`, UTF-8) en een samenvatting toont: aantal per status.
6. Exitcode 1 geeft als er een server met status `critical` is.

## Testserver

Je hoeft geen echte API te hebben. Zet het JSON-voorbeeld in `servers.json` en start een lokale server:

```bash change
python3 -m http.server 8000
```

Dit serveert de map op `http://localhost:8000/`. Stop met Ctrl+C. Alleen voor een test op je eigen machine, nooit op een netwerk waar anderen bij kunnen. Zet `API_URL` op `http://localhost:8000/servers.json`.

## Uitwerking Python

Vereist `pip install requests`, bij voorkeur in een virtuele omgeving.

```python safe
import csv
import os
import sys
import time

import requests

URL = os.environ.get("API_URL", "http://localhost:8000/servers.json")
TOKEN = os.environ.get("API_TOKEN")
TIJDELIJK = {429, 500, 502, 503, 504}


def haal_op(url, pogingen=3):
    headers = {"Authorization": f"Bearer {TOKEN}"} if TOKEN else {}
    for poging in range(1, pogingen + 1):
        try:
            r = requests.get(url, headers=headers, timeout=10)
        except (requests.ConnectionError, requests.Timeout) as e:
            fout = str(e)
        else:
            if r.status_code not in TIJDELIJK:
                r.raise_for_status()
                return r.json()
            fout = f"HTTP {r.status_code}"
        if poging == pogingen:
            raise RuntimeError(f"API niet bereikbaar na {pogingen} pogingen: {fout}")
        time.sleep(2 ** poging)


def main():
    data = haal_op(URL)
    servers = data.get("servers")
    if not isinstance(servers, list):
        sys.exit("Onverwacht formaat: 'servers' ontbreekt of is geen lijst")
    for s in servers:
        if "naam" not in s or "status" not in s:
            sys.exit(f"Ongeldig item: {s}")

    with open("servers.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["naam", "status", "cpu_pct"])
        for s in servers:
            w.writerow([s["naam"], s["status"], s.get("cpu_pct", "")])

    telling = {}
    for s in servers:
        telling[s["status"]] = telling.get(s["status"], 0) + 1
    print(telling)
    sys.exit(1 if telling.get("critical") else 0)


if __name__ == "__main__":
    main()
```

## Uitwerking PowerShell

```powershell safe
$url = if ($env:API_URL) { $env:API_URL } else { 'http://localhost:8000/servers.json' }
$headers = @{}
if ($env:API_TOKEN) { $headers.Authorization = "Bearer $env:API_TOKEN" }

function Get-ApiData([string]$Url, [int]$Pogingen = 3) {
    for ($i = 1; $i -le $Pogingen; $i++) {
        try {
            return Invoke-RestMethod -Uri $Url -Headers $headers -TimeoutSec 10 -ErrorAction Stop
        } catch {
            $code = $_.Exception.Response.StatusCode.value__
            if ($code -and $code -notin 429, 500, 502, 503, 504) { throw }
            if ($i -eq $Pogingen) { throw "API niet bereikbaar na $Pogingen pogingen: $($_.Exception.Message)" }
            Start-Sleep -Seconds ([math]::Pow(2, $i))
        }
    }
}

$data = Get-ApiData $url
if ($data.servers -isnot [array]) { throw "Onverwacht formaat: 'servers' ontbreekt" }
$data.servers | Select-Object naam, status, cpu_pct |
    Export-Csv -Path .\servers.csv -Delimiter ';' -NoTypeInformation -Encoding UTF8
$data.servers | Group-Object status | Select-Object Name, Count
if ($data.servers | Where-Object status -eq 'critical') { exit 1 }
```

Het uitlezen van de statuscode uit de uitzondering werkt anders in Windows PowerShell 5.1 en PowerShell 7. Test dat op jouw versie.

## Testaanpak

1. Draai met de lokale server: CSV en samenvatting verschijnen, exitcode 1 door `app01` (critical).
2. Pas `servers.json` aan zodat er geen critical meer is: exitcode 0.
3. Stop de server: het script probeert drie keer en meldt een duidelijke fout.
4. Vraag een niet-bestaand bestand (`/bestaatniet.json`): meteen een fout, geen herhaling.
5. Breek het JSON-formaat (verwijder `servers`): het script meldt een formaatfout.
6. Controleer met `echo $?` (Bash) of `$LASTEXITCODE` (PowerShell) de exitcode.

## Beoordelingscriteria

| Criterium | Goed | Onvoldoende |
| --- | --- | --- |
| Geheimen | Token uit de omgeving, niet gelogd | Token in de code of in het logboek |
| Time-out en retry | Time-out, beperkte herhaling met backoff | Geen time-out, oneindige herhaling |
| Foutonderscheid | Tijdelijke en permanente fouten verschillend behandeld | Alles herhalen of niets |
| Validatie | Formaat gecontroleerd voor verwerking | Vertrouwt blind op de API |
| Uitvoer | Correcte CSV en samenvatting | Ruwe dump op het scherm |
| Exitcode | Weerspiegelt de uitkomst | Altijd 0 |

## Risico's

- Een token in het script of de commandoregel lekt via geschiedenis en proceslijst.
- Zonder time-out blijft een script eindeloos hangen en stapelen geplande runs zich op.
- Veel herhalingen zonder wachttijd kunnen een API overbelasten of een blokkade veroorzaken.
- API-data kan onverwachte waarden bevatten. Behandel velden als onbetrouwbare invoer, vooral als je ze in commando's gebruikt.

## Veelvoorkomende fouten

- Paginering vergeten: de API geeft maar een deel van de data. Zie het artikel over API-paginering.
- Certificaatfouten uitzetten in plaats van de oorzaak op te lossen.
- Getallen als tekst wegschrijven en dan fout sorteren.

## Controle achteraf

Het aantal regels in de CSV is gelijk aan het aantal servers in de API-uitvoer, de samenvatting klopt, en een bewust uitgevallen API geeft een nette fout met exitcode ongelijk aan 0.
