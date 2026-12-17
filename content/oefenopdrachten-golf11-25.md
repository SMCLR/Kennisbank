---
id: oefenopdracht-sql-group-by-having
title: Oefenopdracht: Totalen per groep berekenen met GROUP BY en HAVING
category: oefenopdrachten
subcategory: applicaties-databases
description: De student maakt een omzetoverzicht per maand en filtert groepen met HAVING in plaats van WHERE.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [SQL, PostgreSQL, Aggregatie]
tags: [oefenopdracht, oefening, sql, group-by, having, aggregatie]
labs: [Een PostgreSQL-database met een tabel bestellingen]
wp: [B1-K1-W2]
status: general
source: PostgreSQL | https://www.postgresql.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je berekent totalen per groep met GROUP BY en leert het verschil tussen WHERE (filtert rijen voor het groeperen) en HAVING (filtert groepen na het groeperen).

## De opdracht

Maak de tabel en vul die met testgegevens.

```sql
CREATE TABLE bestellingen (
  id SERIAL PRIMARY KEY,
  klant TEXT NOT NULL,
  besteldatum DATE NOT NULL,
  bedrag NUMERIC(8,2) NOT NULL
);

INSERT INTO bestellingen (klant, besteldatum, bedrag) VALUES
('Jansen', '2026-01-05', 120.00),
('Jansen', '2026-01-20', 80.00),
('De Vries', '2026-01-22', 45.50),
('Bakker', '2026-02-03', 300.00),
('De Vries', '2026-02-14', 60.00),
('Bakker', '2026-02-28', 25.00);
```

1. Toon per maand het aantal bestellingen en de totale omzet, gesorteerd op maand.

```sql
SELECT date_trunc('month', besteldatum) AS maand,
       COUNT(*) AS aantal,
       SUM(bedrag) AS omzet
FROM bestellingen
GROUP BY date_trunc('month', besteldatum)
ORDER BY maand;
```

2. Toon alleen de klanten met een totaalbedrag boven 100 euro. Gebruik HAVING.

```sql
SELECT klant, SUM(bedrag) AS totaal
FROM bestellingen
GROUP BY klant
HAVING SUM(bedrag) > 100;
```

3. Combineer beide: tel alleen bestellingen vanaf 1 februari (WHERE) en toon daarna alleen klanten met meer dan een bestelling (HAVING COUNT(*) > 1).
4. Leg in twee zinnen uit waarom `WHERE SUM(bedrag) > 100` een foutmelding geeft.

## Beoordelingscriteria

- Elke kolom in de SELECT die geen aggregaatfunctie is, staat ook in GROUP BY.
- WHERE filtert rijen, HAVING filtert groepen; je gebruikt ze op de juiste plek.
- De uitkomst van stap 2 bevat Jansen (200,00), Bakker (325,00) en De Vries (105,50). Pas de grens aan naar 150 en controleer dat De Vries dan verdwijnt.

## Controle achteraf

Controleer de uitkomst met de hand: tel de bedragen per klant zelf op en vergelijk. Verwijder de testtabel daarna met `DROP TABLE bestellingen;` in je eigen oefendatabase.
---
id: oefenopdracht-sql-transactie-rollback
title: Oefenopdracht: Een foutieve wijziging ongedaan maken met BEGIN, ROLLBACK en COMMIT
category: oefenopdrachten
subcategory: applicaties-databases
description: De student voert een UPDATE uit binnen een transactie, controleert het resultaat en draait het terug of legt het vast.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [SQL, PostgreSQL, Transacties]
tags: [oefenopdracht, oefening, sql, transactie, rollback, commit]
labs: [Een PostgreSQL-database met een tabel producten, toegang via psql]
wp: [B1-K1-W2]
status: general
source: PostgreSQL | https://www.postgresql.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert een wijziging eerst in een transactie uit te voeren, het resultaat te controleren en pas daarna vast te leggen. Bij een fout draai je alles terug.

## De opdracht

Gebruik een testdatabase, nooit een productiedatabase.

```sql
CREATE TABLE producten (
  id SERIAL PRIMARY KEY,
  naam TEXT NOT NULL,
  prijs NUMERIC(8,2) NOT NULL
);
INSERT INTO producten (naam, prijs) VALUES
('Muis', 15.00), ('Toetsenbord', 30.00), ('Monitor', 150.00);
```

1. Je wilt de prijs van de muis verhogen, maar je vergeet de WHERE-clausule. Start een transactie en voer de fout uit.

```sql
BEGIN;
UPDATE producten SET prijs = 20.00;
SELECT * FROM producten;
```

2. Zie dat alle drie de prijzen veranderd zijn. Draai de wijziging terug.

```sql
ROLLBACK;
SELECT * FROM producten;
```

3. Controleer dat de oorspronkelijke prijzen terug zijn.
4. Voer de wijziging nu goed uit en leg die vast.

```sql
BEGIN;
UPDATE producten SET prijs = 20.00 WHERE naam = 'Muis';
SELECT * FROM producten;
COMMIT;
```

5. Open een tweede psql-sessie. Voer in sessie 1 een UPDATE uit zonder COMMIT en lees de rij in sessie 2. Noteer welke prijs sessie 2 ziet en leg uit waarom.

## Beoordelingscriteria

- Na stap 3 staan alle prijzen op de beginwaarde.
- Na stap 4 is alleen de muis veranderd.
- In stap 5 ziet sessie 2 de oude prijs, omdat de wijziging nog niet is vastgelegd.
- Je legt uit dat een transactie alles of niets uitvoert.

## Controle achteraf

Controleer dat er geen openstaande transactie meer is: de psql-prompt toont geen `*` achter de databasenaam. Sluit beide sessies en verwijder de tabel met `DROP TABLE producten;` in je oefendatabase.
---
id: oefenopdracht-sql-view-rapportagegebruiker
title: Oefenopdracht: Een view aanmaken en alleen leesrechten geven aan een rapportagegebruiker
category: oefenopdrachten
subcategory: applicaties-databases
description: De student verbergt gevoelige kolommen achter een view en toont aan dat de rapportagegebruiker de onderliggende tabel niet kan lezen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SQL, PostgreSQL, Rechtenbeheer]
tags: [oefenopdracht, oefening, sql, view, grant, rechten]
labs: [Een PostgreSQL-database met een tabel medewerkers, een superuser voor het inrichten]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: PostgreSQL | https://www.postgresql.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je geeft een rapportagegebruiker alleen toegang tot niet-gevoelige kolommen via een view en bewijst dat de tabel zelf afgeschermd blijft.

## De opdracht

```sql
CREATE TABLE medewerkers (
  id SERIAL PRIMARY KEY,
  naam TEXT NOT NULL,
  afdeling TEXT NOT NULL,
  salaris NUMERIC(8,2) NOT NULL,
  bsn TEXT NOT NULL
);
INSERT INTO medewerkers (naam, afdeling, salaris, bsn) VALUES
('A. Jansen', 'ICT', 3500.00, 'testwaarde-1'),
('B. de Vries', 'Verkoop', 3100.00, 'testwaarde-2');
```

1. Maak een view met alleen naam en afdeling.

```sql
CREATE VIEW medewerkers_overzicht AS
SELECT naam, afdeling FROM medewerkers;
```

2. Maak de rapportagegebruiker en geef alleen leesrechten op de view.

```sql
CREATE ROLE rapport LOGIN PASSWORD '<wachtwoord>';
GRANT SELECT ON medewerkers_overzicht TO rapport;
```

3. Log in als rapport en voer uit:

```sql
SELECT * FROM medewerkers_overzicht;
SELECT * FROM medewerkers;
```

4. De eerste query werkt. De tweede geeft een melding dat toestemming ontbreekt (permission denied for table medewerkers). Noteer de volledige melding.
5. Probeer als rapport een `INSERT INTO medewerkers_overzicht ...` en noteer de melding.

## Beoordelingscriteria

- De view bevat geen salaris en geen BSN.
- De rol rapport heeft alleen SELECT op de view en geen rechten op de tabel.
- Je kunt uitleggen waarom de view de tabel leest met de rechten van de eigenaar van de view, en dat dit het afschermen mogelijk maakt.

## Controle achteraf

Controleer de rechten met `\dp medewerkers*` in psql. Alleen de view moet de rol rapport vermelden. Ruim de oefening op als superuser:

```sql
DROP VIEW medewerkers_overzicht;
DROP ROLE rapport;
DROP TABLE medewerkers;
```
---
id: oefenopdracht-erd-uitleensysteem
title: Oefenopdracht: Een entity-relationshipdiagram tekenen voor een uitleensysteem
category: oefenopdrachten
subcategory: applicaties-databases
description: De student bepaalt entiteiten, attributen, sleutels en kardinaliteiten voor het uitlenen van laptops aan studenten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ERD, Databaseontwerp, Normalisatie]
tags: [oefenopdracht, oefening, erd, databaseontwerp, kardinaliteit, sleutels]
labs: [Een tekentool zoals draw.io of pen en papier]
wp: [B1-K1-W1]
status: general
source: draw.io | https://www.drawio.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je vertaalt een beschrijving van een uitleensysteem naar een entity-relationshipdiagram (ERD) met entiteiten, sleutels en relaties.

## De opdracht

De school leent laptops uit aan studenten. Een student kan meerdere laptops tegelijk of na elkaar lenen. Een laptop is op een moment aan maximaal een student uitgeleend. Bij elke uitleen worden de uitleendatum en de uiterste inleverdatum vastgelegd, en later de werkelijke inleverdatum.

1. Onderstreep in de tekst de zelfstandige naamwoorden en kies de entiteiten: student, laptop en uitleen.
2. Werk de attributen uit en kies per entiteit een primaire sleutel.

| Entiteit | Attributen | Primaire sleutel |
|---|---|---|
| student | studentnummer, naam, e-mailadres, klas | studentnummer |
| laptop | laptop_id, merk, model, serienummer, status | laptop_id |
| uitleen | uitleen_id, uitleendatum, uiterste_datum, inleverdatum | uitleen_id |

3. Leg de relaties vast met kardinaliteit. Een student heeft nul of meer uitleningen (1 op N), een laptop heeft nul of meer uitleningen over de tijd (1 op N), en elke uitleen hoort bij precies een student en precies een laptop.
4. Voeg de vreemde sleutels studentnummer en laptop_id toe aan uitleen.
5. Teken het diagram met een tool naar keuze. Gebruik de ene notatie, bijvoorbeeld de kraaienpoot, consequent.
6. Beantwoord: waarom is uitleen een aparte entiteit en geen kolom bij laptop?

## Beoordelingscriteria

- Elke entiteit heeft een primaire sleutel en geen attribuut staat dubbel in twee entiteiten.
- De relaties hebben een kardinaliteit en een werkwoord, zoals leent.
- Het ontwerp legt de uitleengeschiedenis vast.
- De regel dat een laptop op een moment maar aan een student is uitgeleend, staat als aantekening bij het diagram, omdat een ERD die niet vanzelf afdwingt.

## Controle achteraf

Loop het diagram na met drie voorbeeldgevallen: een student met twee laptops, een laptop die vorig jaar aan een andere student was uitgeleend en een nog niet ingeleverde laptop. Controleer dat elk geval in het ontwerp past zonder extra kolommen.
---
id: oefenopdracht-powershell-csv-groeperen-rapport
title: Oefenopdracht: Een CSV-bestand inlezen, groeperen en samenvatten met PowerShell
category: oefenopdrachten
subcategory: automatisering
description: De student gebruikt Import-Csv, Group-Object en Measure-Object om een overzicht per afdeling te maken en te exporteren.
kind: template
platform: Windows
difficulty: gemiddeld
tech: [PowerShell, CSV, Rapportage]
tags: [oefenopdracht, oefening, powershell, import-csv, group-object, measure-object]
labs: [Een Windows-machine met PowerShell 5.1 of 7, een tekstbestand licenties.csv]
wp: [B1-K1-W3]
status: general
source: Microsoft Learn | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest gegevens uit een CSV-bestand, groepeert ze per afdeling, berekent totalen en schrijft het resultaat naar een nieuw CSV-bestand.

## De opdracht

Maak het bestand licenties.csv met deze inhoud:

```text
gebruiker,afdeling,pakket,kosten
anna,ICT,Visio,15.50
bas,ICT,Project,25.00
carla,Verkoop,Office,12.00
dirk,Verkoop,Office,12.00
eva,HR,Office,12.00
```

1. Lees het bestand in en bekijk de eerste regels.

```powershell
$data = Import-Csv .\licenties.csv
$data | Select-Object -First 3
```

2. Let op dat kosten als tekst binnenkomt. Zet het om naar een getal wanneer je rekent.
3. Groepeer per afdeling en bereken aantal en totaalkosten.

```powershell
$rapport = $data | Group-Object afdeling | ForEach-Object {
    $som = ($_.Group | ForEach-Object { [decimal]$_.kosten } |
        Measure-Object -Sum).Sum
    [pscustomobject]@{
        Afdeling = $_.Name
        Aantal   = $_.Count
        Totaal   = $som
    }
}
$rapport | Sort-Object Totaal -Descending
```

4. Exporteer het resultaat.

```powershell
$rapport | Export-Csv .\rapport.csv -NoTypeInformation
```

5. Pas het script aan zodat alleen afdelingen met een totaal boven 20 euro worden geëxporteerd, met `Where-Object`.

## Beoordelingscriteria

- Het rapport toont ICT met 2 licenties en 40,50, Verkoop met 2 en 24,00, en HR met 1 en 12,00.
- Je rekent met [decimal] en niet met tekst.
- Het geëxporteerde bestand opent correct in Excel of Kladblok.
- Je legt uit wat een object in de pijplijn is en waarom Group-Object een eigenschap Group heeft.

## Controle achteraf

Open rapport.csv en tel de totalen met de hand na. Controleer dat het script opnieuw gedraaid hetzelfde bestand oplevert en geen extra regels toevoegt.
---
id: oefenopdracht-pester-test-functie
title: Oefenopdracht: Een eenvoudige Pester-test schrijven voor een eigen PowerShell-functie
category: oefenopdrachten
subcategory: automatisering
description: De student schrijft tests voor normale invoer en foutgevallen en laat de functie pas aanpassen als een test faalt.
kind: template
platform: Windows
difficulty: gevorderd
tech: [PowerShell, Pester, Testen]
tags: [oefenopdracht, oefening, pester, powershell, unittest, tdd]
labs: [Een Windows-machine met PowerShell en de module Pester]
wp: [B1-K1-W3]
status: general
source: Pester | https://pester.dev/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je schrijft eerst tests en daarna de functie, zodat je ziet dat een test echt faalt voordat de code goed is.

## De opdracht

De functie `Get-SchijfStatus` krijgt een percentage vrije ruimte en geeft Goed (vanaf 20), Waarschuwing (10 tot 19) of Kritiek (onder 10). Een waarde buiten 0 tot 100 geeft een fout.

1. Controleer dat Pester beschikbaar is: `Get-Module -ListAvailable Pester`. Installeer zo nodig met `Install-Module Pester -Scope CurrentUser`.
2. Maak SchijfStatus.Tests.ps1 en schrijf de tests eerst.

```powershell
BeforeAll {
    . $PSScriptRoot\SchijfStatus.ps1
}

Describe 'Get-SchijfStatus' {
    It 'geeft Goed bij 50 procent' {
        Get-SchijfStatus -VrijProcent 50 | Should -Be 'Goed'
    }
    It 'geeft Waarschuwing bij 15 procent' {
        Get-SchijfStatus -VrijProcent 15 | Should -Be 'Waarschuwing'
    }
    It 'geeft Kritiek bij 5 procent' {
        Get-SchijfStatus -VrijProcent 5 | Should -Be 'Kritiek'
    }
    It 'geeft een fout bij 150' {
        { Get-SchijfStatus -VrijProcent 150 } | Should -Throw
    }
}
```

3. Maak SchijfStatus.ps1 met een lege functie en draai `Invoke-Pester .\SchijfStatus.Tests.ps1`. Alle tests moeten falen.
4. Schrijf de functie met `[ValidateRange(0,100)]` op de parameter en de drie drempels. Draai de tests opnieuw.
5. Voeg tests toe voor de grenswaarden 20, 19, 10 en 9. Pas de functie alleen aan als een test faalt.

## Beoordelingscriteria

- Je hebt bewezen dat de tests eerst falen en daarna slagen.
- De grenswaarden zitten in de tests, niet alleen de middenwaarden.
- Je legt uit waarom een test die nooit kan falen waardeloos is.

## Controle achteraf

Draai `Invoke-Pester` een laatste keer: alle tests slagen en het aantal gefaalde tests is 0. Controleer dat je de tests niet hebt aangepast om de functie te laten slagen.
---
id: oefenopdracht-git-revert-foutieve-commit
title: Oefenopdracht: Een foutieve commit veilig terugdraaien met git revert
category: oefenopdrachten
subcategory: automatisering
description: De student draait een gepushte commit terug zonder de geschiedenis te herschrijven en legt het verschil met reset uit.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Git, Versiebeheer]
tags: [oefenopdracht, oefening, git, revert, reset, geschiedenis]
labs: [Git op een oefenmachine, een leeg testrepository met een tweede map als remote]
wp: [B1-K1-W3]
status: general
source: Git | https://git-scm.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je draait een commit terug die al met anderen is gedeeld, zonder de geschiedenis te herschrijven.

## De opdracht

Werk in een testrepository, niet in een echt project.

```bash
git init --bare ../remote.git
git init oefen && cd oefen
git remote add origin ../remote.git
echo "versie 1" > config.txt && git add . && git commit -m "Eerste versie"
echo "WACHTWOORD-TEST" >> config.txt && git commit -am "Foutieve wijziging"
echo "versie 3" > notities.txt && git add . && git commit -m "Notities toegevoegd"
git push -u origin HEAD
```

1. Bekijk de geschiedenis met `git log --oneline` en noteer de hash van Foutieve wijziging.
2. Draai die commit terug:

```bash
git revert <hash>
```

3. Sla het commitbericht op en bekijk `git log --oneline`. Er staat nu een nieuwe commit bovenaan; de oude blijft bestaan.
4. Controleer dat config.txt weer de oude inhoud heeft en notities.txt behouden is.
5. Push met `git push`. Dit werkt zonder geweld, omdat de geschiedenis alleen groeit.
6. Leg in een tabel het verschil uit:

| Commando | Wat gebeurt er | Veilig na push? |
|---|---|---|
| git revert | Maakt een nieuwe commit die de wijziging omkeert | Ja |
| git reset | Verplaatst de branch naar een eerdere commit | Nee, tenzij niemand de commits heeft |

7. Beantwoord: waarom is een geheim dat je per ongeluk hebt gecommit na een revert nog steeds in de geschiedenis te vinden, en wat moet je dan ook doen?

## Beoordelingscriteria

- De terugdraaiing is een nieuwe commit en geen herschreven geschiedenis.
- Je legt uit dat een gelekt geheim ook vernieuwd moet worden.

## Controle achteraf

Voer `git log --oneline` en `git diff HEAD~3 HEAD -- config.txt` uit. Het verschil moet leeg zijn, omdat config.txt weer gelijk is aan de eerste versie.
---
id: oefenopdracht-github-actions-scriptcontrole
title: Oefenopdracht: Scripts automatisch laten controleren met een GitHub Actions-workflow
category: oefenopdrachten
subcategory: automatisering
description: De student maakt een workflow die bij elke push ShellCheck of PSScriptAnalyzer draait en een fout laat zien in de pull request.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [GitHub Actions, ShellCheck, CI]
tags: [oefenopdracht, oefening, github-actions, shellcheck, ci, pull-request]
labs: [Een eigen GitHub-repository met een map scripts, een branch voor de oefening]
wp: [B1-K1-W3]
status: general
source: GitHub Docs | https://docs.github.com/actions | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat een workflow bij elke push en pull request je shell-scripts controleren, zodat fouten zichtbaar zijn voordat iemand het script gebruikt.

## De opdracht

1. Maak in je repository een script scripts/opruimen.sh met een bewuste fout:

```bash
#!/bin/bash
map=$1
rm -rf $map/tmp
```

2. Maak het bestand .github/workflows/scriptcontrole.yml.

```yaml
name: Scriptcontrole
on:
  push:
  pull_request:
jobs:
  shellcheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: ShellCheck draaien
        run: shellcheck scripts/*.sh
```

3. Commit op een nieuwe branch, push en open een pull request. Open het tabblad Actions en bekijk de run.
4. De run faalt omdat ShellCheck de variabele zonder aanhalingstekens meldt (melding SC2086). Lees de melding in het logboek.
5. Herstel het script door `"$map"/tmp` te gebruiken en controleer ook of `$1` leeg kan zijn. Push opnieuw en zie dat de run groen wordt.
6. Voor PowerShell-scripts kun je een tweede stap toevoegen met de module PSScriptAnalyzer en het commando `Invoke-ScriptAnalyzer -Path . -Recurse`. Beschrijf in twee zinnen welke bestanden die stap zou controleren.

## Beoordelingscriteria

- De workflow draait automatisch bij push en pull request.
- De eerste run faalt aantoonbaar op het script met de fout, de tweede slaagt.
- Je legt uit waarom de fout in dit script gevaarlijk is: een lege of spatiehoudende waarde laat rm een ander pad verwijderen.

## Controle achteraf

Controleer in de pull request dat de statuscontrole zichtbaar is. Voer het script niet uit op een echte map. Verwijder de oefenbranch na afloop.
---
id: oefenopdracht-python-logbestand-fouten-per-uur
title: Oefenopdracht: Foutmeldingen per uur tellen in een logbestand met Python
category: oefenopdrachten
subcategory: automatisering
description: De student leest een logbestand regel voor regel, haalt tijdstip en niveau eruit en schrijft een telling per uur naar CSV.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Python, Logbestanden, CSV]
tags: [oefenopdracht, oefening, python, logbestand, collections, csv]
labs: [Python 3 op een oefenmachine, een tekstbestand app.log]
wp: [B1-K1-W3]
status: general
source: Python | https://www.python.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je verwerkt een logbestand zonder het geheel in het geheugen te laden en maakt een telling van het aantal ERROR-regels per uur.

## De opdracht

Maak app.log met dit formaat:

```text
2026-12-01 08:05:12 INFO Dienst gestart
2026-12-01 08:41:40 ERROR Database niet bereikbaar
2026-12-01 09:02:03 ERROR Time-out bij inloggen
2026-12-01 09:15:27 WARNING Trage reactie
2026-12-01 09:59:59 ERROR Database niet bereikbaar
```

1. Schrijf telfouten.py. Lees het bestand regel voor regel.

```python
import csv
from collections import Counter

tellers = Counter()
with open("app.log", encoding="utf-8") as bestand:
    for regel in bestand:
        delen = regel.split(maxsplit=3)
        if len(delen) < 3:
            continue
        datum, tijd, niveau = delen[0], delen[1], delen[2]
        if niveau == "ERROR":
            uur = f"{datum} {tijd[:2]}:00"
            tellers[uur] += 1

with open("fouten_per_uur.csv", "w", newline="", encoding="utf-8") as uit:
    schrijver = csv.writer(uit)
    schrijver.writerow(["uur", "aantal"])
    for uur in sorted(tellers):
        schrijver.writerow([uur, tellers[uur]])
```

2. Draai het script met `python telfouten.py` en open fouten_per_uur.csv.
3. Voeg een regel toe zonder tijdstip en controleer dat het script niet crasht.
4. Breid het script uit zodat het bestandsnaam en niveau als argumenten accepteert met `argparse`.

## Beoordelingscriteria

- De uitvoer toont 08:00 met 1 fout en 09:00 met 2 fouten.
- Het bestand wordt regel voor regel gelezen, niet in een keer.
- Regels die niet in het formaat passen, worden overgeslagen.
- Je legt uit waarom `with open` het bestand ook bij een fout sluit.

## Controle achteraf

Tel de ERROR-regels met de hand en vergelijk met de som in het CSV-bestand. Test het script met een leeg bestand: het schrijft dan alleen de kopregel.
---
id: oefenopdracht-ansible-template-handler
title: Oefenopdracht: Een configuratiebestand uitrollen met een Ansible-template en een handler
category: oefenopdrachten
subcategory: automatisering
description: De student genereert een configuratie met Jinja2-variabelen per host en laat de dienst alleen herstarten als het bestand verandert.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Ansible, Jinja2, Linux]
tags: [oefenopdracht, oefening, ansible, template, handler, idempotentie]
labs: [Een Ansible-controller en twee Ubuntu-servers (web1 en web2) bereikbaar via SSH]
wp: [B1-K1-W3]
status: general
source: Ansible | https://www.ansible.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je rolt per host een eigen configuratiebestand uit met een template, en laat de dienst alleen herstarten wanneer het bestand echt verandert.

## De opdracht

Gebruik een inventory met web1 en web2 in de groep webservers.

1. Voeg per host een variabele toe in inventory.ini.

```ini
[webservers]
web1 poort=8081
web2 poort=8082
```

2. Maak templates/app.conf.j2.

```text
# Beheerd door Ansible, handmatige wijzigingen gaan verloren
servernaam = {{ inventory_hostname }}
poort = {{ poort }}
```

3. Maak playbook.yml.

```yaml
- hosts: webservers
  become: true
  tasks:
    - name: Configuratie plaatsen
      ansible.builtin.template:
        src: templates/app.conf.j2
        dest: /etc/app.conf
        mode: "0644"
      notify: Herstart app
  handlers:
    - name: Herstart app
      ansible.builtin.service:
        name: cron
        state: restarted
```

De service cron is hier een veilige stand-in voor je eigen dienst; vervang de naam door je eigen dienst wanneer die bestaat.

4. Draai `ansible-playbook -i inventory.ini playbook.yml`. De taak staat op changed en de handler draait.
5. Draai het opnieuw. De taak staat nu op ok en de handler draait niet.
6. Wijzig de poort van web2 in de inventory en draai opnieuw. Alleen web2 verandert.
7. Gebruik `--check --diff` om een wijziging te bekijken zonder uit te voeren.

## Beoordelingscriteria

- Bij de tweede run is het resultaat changed=0.
- Het bestand op web1 en web2 bevat elk de eigen servernaam en poort.
- Je legt uit wat idempotent betekent en waarom een handler alleen bij een wijziging draait.

## Controle achteraf

Controleer op beide servers met `cat /etc/app.conf` dat de inhoud klopt. Noteer wat er gebeurt als je het bestand handmatig wijzigt en het playbook opnieuw draait.
