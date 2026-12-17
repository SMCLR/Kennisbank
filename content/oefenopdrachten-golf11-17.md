---
id: oefen-sec-avg-verwerkingsregister
title: Oefenopdracht: Een verwerking vastleggen in het AVG-verwerkingsregister
category: oefenopdrachten
subcategory: privacy
description: Leg doel, grondslag, gegevenscategorieën en bewaartermijn van een verwerking vast in een verwerkingsregister.
kind: template
platform: Spreadsheet of documentatiesysteem
difficulty: beginner
tech: [AVG, Verwerkingsregister]
tags: [oefenopdracht, avg, privacy, verwerkingsregister, grondslag, bewaartermijn]
wp: [B1-K1-W3]
status: general
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een persoonsgegevensverwerking zo te beschrijven dat een collega of toezichthouder begrijpt wat er met de gegevens gebeurt. Het register volgt uit artikel 30 van de AVG.

## Voorbereiding

Je hebt een spreadsheet of wiki en de beschrijving van een verwerking. Casus: de servicedesk bewaart gebruikersnaam, e-mailadres, telefoonnummer en ticketinhoud in een ticketsysteem van een externe leverancier.

## Opdracht

1. Maak een tabel met de kolommen uit de tabel hieronder.
2. Vul de rij in voor de verwerking van tickets.
3. Kies de grondslag uit de zes mogelijkheden van artikel 6 (toestemming, overeenkomst, wettelijke verplichting, vitaal belang, algemeen belang, gerechtvaardigd belang) en motiveer je keuze in één zin.
4. Noteer wie de verwerker is en of er een verwerkersovereenkomst bestaat.
5. Bepaal een bewaartermijn en wat er daarna gebeurt.

| Kolom | Voorbeeldinvulling |
|---|---|
| Naam verwerking | Afhandeling van ICT-meldingen |
| Doel | Storingen en verzoeken van medewerkers oplossen |
| Grondslag | Gerechtvaardigd belang: de organisatie moet ICT kunnen ondersteunen |
| Betrokkenen | Medewerkers |
| Categorieën gegevens | Naam, e-mailadres, telefoonnummer, inhoud van de melding |
| Ontvangers | Leverancier van het ticketsysteem (verwerker) |
| Doorgifte buiten de EU | Nee, of benoem het land en de waarborg |
| Bewaartermijn | Bijvoorbeeld 2 jaar na afsluiten, daarna verwijderen |
| Beveiliging | Toegang per rol, versleuteld transport, logging |

## Controle achteraf

- Elke kolom is ingevuld en niets is vaag gelaten, zoals "diversen".
- De grondslag is gekozen uit artikel 6 en toegelicht.
- De bewaartermijn is een concreet getal met een actie erna.
- Je kunt uitleggen waarom een tickettekst met gezondheidsinformatie extra aandacht vraagt.

---
id: oefen-sd-onboarding
title: Oefenopdracht: Een indiensttreding afhandelen met een onboardingchecklist
category: oefenopdrachten
subcategory: processen
description: Regel accounts, licenties, apparatuur en toegang voor een nieuwe medewerker aan de hand van een checklist.
kind: template
platform: Windows Server met Active Directory
difficulty: beginner
tech: [Active Directory, PowerShell]
tags: [oefenopdracht, onboarding, servicedesk, account, checklist, groepen]
wp: [B1-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je handelt een aanvraag voor een nieuwe medewerker volledig af en legt vast wat je hebt geregeld.

## Voorbereiding

Je hebt een testdomein met een OU Medewerkers en een groep GRP-Verkoop. Aanvraag: Jan Jansen start maandag bij Verkoop met een laptop en toegang tot de verkoopmap.

## Opdracht

1. Maak een checklist met de punten: account, groepen, mailbox of licentie, laptop, telefoon, toegangspas, uitleg aan de medewerker.
2. Maak het account aan met een tijdelijk wachtwoord dat bij de eerste aanmelding gewijzigd moet worden.
3. Voeg het account toe aan de groep van de afdeling.
4. Registreer de laptop op naam van de medewerker.
5. Vink elk punt af met datum en uitvoerder.

```powershell change
New-ADUser -Name "Jan Jansen" -SamAccountName jjansen -UserPrincipalName jjansen@bedrijf.example -Path "OU=Medewerkers,DC=bedrijf,DC=example" -AccountPassword (Read-Host -AsSecureString "Tijdelijk wachtwoord") -ChangePasswordAtLogon $true -Enabled $true
Add-ADGroupMember -Identity "GRP-Verkoop" -Members jjansen
```

Typ het wachtwoord alleen in het verborgen invoerveld, nooit in het commando of in het ticket.

## Controle achteraf

- `Get-ADUser jjansen -Properties MemberOf` toont de groep GRP-Verkoop.
- Een testaanmelding dwingt een nieuw wachtwoord af.
- De checklist is volledig ingevuld en bij het ticket bewaard.
- Je kunt uitleggen waarom rechten via groepen verlopen en niet per persoon.

---
id: oefen-sd-offboarding
title: Oefenopdracht: Een uitdiensttreding afhandelen voor accounts, apparatuur en gegevens
category: oefenopdrachten
subcategory: processen
description: Trek toegang in, draag gegevens over en neem apparatuur in bij een vertrekkende medewerker.
kind: template
platform: Windows Server met Active Directory
difficulty: gemiddeld
tech: [Active Directory, PowerShell]
tags: [oefenopdracht, offboarding, servicedesk, account, uitschakelen, overdracht]
wp: [B1-K1-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zorgt dat een vertrekkende medewerker op de laatste werkdag geen toegang meer heeft, zonder dat bedrijfsgegevens verloren gaan.

## Voorbereiding

Je hebt het testaccount jjansen uit de onboardingopdracht en een OU Uitgeschakeld. De leidinggevende wil de bestanden van Jan overnemen.

## Opdracht

1. Leg vast wanneer het account uitgeschakeld moet worden: bij voorkeur op de laatste werkdag, niet eerder en niet later.
2. Maak een lijst van groepslidmaatschappen voor je ze verwijdert, zodat je de situatie kunt reconstrueren.
3. Schakel het account uit en verplaats het naar de OU Uitgeschakeld.
4. Draag de bestanden en de mailbox over aan de leidinggevende volgens afspraak.
5. Neem laptop, telefoon en pas in en registreer de ontvangst.
6. Plan de definitieve verwijdering na de afgesproken bewaartermijn.

```powershell safe
Get-ADUser jjansen -Properties MemberOf | Select-Object -ExpandProperty MemberOf
```

```powershell change
Disable-ADAccount -Identity jjansen
Move-ADObject -Identity (Get-ADUser jjansen).DistinguishedName -TargetPath "OU=Uitgeschakeld,DC=bedrijf,DC=example"
```

Verwijder het account nog niet. Eerst moet de bewaartermijn verstreken zijn en de overdracht bevestigd.

## Controle achteraf

- `Get-ADUser jjansen -Properties Enabled` toont `Enabled : False`.
- Aanmelden met het account lukt niet meer.
- De leidinggevende heeft de gegevens ontvangen en dat bevestigd.
- Ingenomen apparatuur staat in de registratie met datum.

---
id: oefen-sd-klachtmail
title: Oefenopdracht: Een schriftelijke klacht van een gebruiker professioneel beantwoorden
category: oefenopdrachten
subcategory: communicatie
description: Beantwoord een boze e-mail met erkenning, uitleg en een concrete vervolgstap.
kind: template
platform: E-mail of ticketsysteem
difficulty: beginner
tech: [Ticketsysteem, E-mail]
tags: [oefenopdracht, communicatie, klacht, servicedesk, e-mail, klantgericht]
wp: [B1-K1-W3]
status: general
source: Wikipedia | https://www.wikipedia.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een klacht zakelijk en klantgericht te beantwoorden, zodat de gebruiker zich gehoord voelt en weet wat er gebeurt.

## Voorbereiding

Casus: een medewerker schrijft: "Mijn laptop is nu voor de derde keer deze maand uitgevallen en niemand bij jullie doet er iets aan. Dit is onacceptabel." Je hebt de tickethistorie: twee eerdere meldingen zijn gesloten zonder oorzaak.

## Opdracht

1. Lees de mail en markeer het feitelijke probleem en de emotie.
2. Schrijf een antwoord van maximaal 150 woorden met deze opbouw: erkenning, uitleg, actie, termijn, contactpersoon.
3. Vermijd verwijten, jargon en uitspraken als "dat is volgens het beleid".
4. Beloof alleen wat je kunt waarmaken.

| Onderdeel | Voorbeeldzin |
|---|---|
| Erkenning | Vervelend dat uw laptop opnieuw is uitgevallen, dat begrijp ik. |
| Uitleg | De eerdere meldingen zijn gesloten zonder dat de oorzaak is gevonden. Dat had niet mogen gebeuren. |
| Actie | Ik laat de laptop vandaag onderzoeken en bied u een vervangend toestel aan. |
| Termijn | U hoort uiterlijk morgen 12.00 uur van mij. |
| Contact | U kunt mij rechtstreeks bereiken op toestel 123. |

## Controle achteraf

- Het antwoord noemt het probleem concreet en zonder verwijt.
- Er staat één duidelijke vervolgstap met een tijdstip in.
- Het antwoord is korter dan 150 woorden.
- Je hebt de oorspronkelijke tickets aan het nieuwe ticket gekoppeld.

---
id: oefen-sd-maandrapportage
title: Oefenopdracht: Een maandrapportage met ticketstatistieken opstellen
category: oefenopdrachten
subcategory: rapportage
description: Vat aantallen, doorlooptijden en trends uit een ticketexport samen in een korte rapportage.
kind: template
platform: Windows met PowerShell of spreadsheet
difficulty: gemiddeld
tech: [PowerShell, CSV, Excel]
tags: [oefenopdracht, rapportage, tickets, doorlooptijd, statistiek, servicedesk]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet ruwe ticketdata om in een rapportage waarmee een teamleider kan sturen.

## Voorbereiding

Je hebt een CSV-export tickets.csv met de kolommen Id, Categorie, Aangemaakt en Opgelost. Controleer eerst of de datumnotatie bij jouw regio-instelling goed wordt gelezen.

## Opdracht

1. Tel het aantal tickets per categorie.
2. Bereken de gemiddelde en de langste doorlooptijd in uren.
3. Vergelijk met de vorige maand en noteer het verschil in procenten.
4. Schrijf drie zinnen: wat valt op, wat is de mogelijke oorzaak, wat stel je voor.

```powershell safe
$t = Import-Csv .\tickets.csv
$t | Group-Object Categorie | Sort-Object Count -Descending | Select-Object Name, Count
$t | Where-Object Opgelost | ForEach-Object { ([datetime]$_.Opgelost - [datetime]$_.Aangemaakt).TotalHours } | Measure-Object -Average -Maximum
```

Het filter op `Opgelost` slaat openstaande tickets over, anders klopt het gemiddelde niet.

| Meting | Deze maand | Vorige maand | Verschil |
|---|---|---|---|
| Aantal tickets | 412 | 380 | +8% |
| Gemiddelde doorlooptijd (uur) | 9,5 | 11,2 | -15% |

## Controle achteraf

- De totalen per categorie komen overeen met het aantal regels in de export.
- Openstaande tickets zijn buiten de doorlooptijd gehouden.
- Het verschil in procenten is gerekend op de vorige maand als basis.
- De conclusies bevatten een concreet voorstel, geen losse constatering.

---
id: oefen-sd-laptop-upgrade-esd
title: Oefenopdracht: Werkgeheugen en SSD in een laptop vervangen volgens ESD-richtlijnen
category: oefenopdrachten
subcategory: hardware
description: Vervang componenten veilig met bescherming tegen elektrostatische ontlading en controleer de upgrade daarna.
kind: template
platform: Laptop met SO-DIMM-geheugen en M.2-SSD
difficulty: beginner
tech: [Hardware, ESD, Windows]
tags: [oefenopdracht, hardware, esd, geheugen, ssd, laptop, upgrade]
wp: [B1-K1-W2]
status: general
source: ESD Association | https://www.esda.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je voert een hardwareupgrade uit zonder componenten te beschadigen en stelt daarna vast dat alles wordt herkend.

## Voorbereiding

Je hebt een laptop met bereikbare geheugenmodules en M.2-slot, een polsband of antistatische mat, een geschikte schroevendraaier en de onderhoudshandleiding van het exacte model. Controleer in de handleiding welk type geheugen en welke SSD-vorm ondersteund wordt.

## Opdracht

1. Maak een back-up of image van de gegevens als de SSD vervangen wordt.
2. Sluit de laptop af, haal de netvoeding eruit en verwijder de accu als dat in de handleiding staat.
3. Draag de polsband, raak onbeschilderd metaal aan en pak modules alleen bij de rand vast.
4. Vervang de geheugenmodule en de SSD volgens de handleiding.
5. Sluit de laptop, start hem en controleer de herkenning.

```powershell safe
Get-CimInstance Win32_PhysicalMemory | Select-Object Capacity, Speed
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, Size, HealthStatus
```

Op Linux geeft `lsblk` de schijven en `free -h` het geheugen.

## Controle achteraf

- De opgetelde `Capacity` komt overeen met het nieuwe geheugen.
- De SSD staat in de lijst met status `Healthy`.
- De laptop start zonder foutmelding in het BIOS of op het besturingssysteem.
- Je hebt de oude onderdelen antistatisch bewaard of conform beleid afgevoerd.

---
id: oefen-ont-normaliseren
title: Oefenopdracht: Een ongestructureerde tabel normaliseren tot de derde normaalvorm
category: oefenopdrachten
subcategory: datamodellering
description: Splits een platte spreadsheettabel stapsgewijs op in genormaliseerde tabellen.
kind: template
platform: Database of spreadsheet
difficulty: gemiddeld
tech: [SQL, Normalisatie]
tags: [oefenopdracht, normalisatie, datamodel, database, derde normaalvorm, sleutel]
wp: [B1-K2-W1]
status: general
source: PostgreSQL | https://www.postgresql.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert redundantie en wijzigingsproblemen te voorkomen door een tabel op te splitsen tot de derde normaalvorm (3NF).

## Voorbereiding

Je krijgt deze platte tabel Bestellingen uit een spreadsheet:

| BestelNr | Datum | KlantNr | KlantNaam | KlantPlaats | Artikelen |
|---|---|---|---|---|---|
| 1001 | 2026-03-02 | K1 | De Vries | Utrecht | laptop (2), muis (5) |
| 1002 | 2026-03-04 | K2 | Bakker | Zwolle | laptop (1) |

## Opdracht

1. 1NF: elke cel bevat één waarde. Splits de kolom Artikelen in aparte regels met Artikel en Aantal. Kies de sleutel (BestelNr, Artikel).
2. 2NF: haal gegevens weg die alleen van een deel van de sleutel afhangen. Datum en klantgegevens hangen alleen van BestelNr af, dus naar een eigen tabel Bestelling.
3. 3NF: haal gegevens weg die van een niet-sleutelkolom afhangen. KlantNaam en KlantPlaats hangen van KlantNr af, dus naar een tabel Klant.
4. Teken het resultaat met primaire en refererende sleutels.

Verwacht resultaat:

```text
Klant(KlantNr, KlantNaam, KlantPlaats)
Bestelling(BestelNr, Datum, KlantNr)
Bestelregel(BestelNr, Artikel, Aantal)
```

## Controle achteraf

- Elke kolom hangt af van de sleutel, de hele sleutel en niets anders dan de sleutel.
- Een klantnaam staat nog maar op één plek.
- Je kunt de oorspronkelijke tabel reconstrueren met joins.
- Je kunt een voorbeeld geven van een wijzigingsprobleem in de platte tabel.

---
id: oefen-ont-testplan
title: Oefenopdracht: Een testplan met testgevallen opstellen voor een applicatie-uitrol
category: oefenopdrachten
subcategory: kwaliteit
description: Leg testgevallen met verwachte uitkomst en acceptatiecriteria vast voor een uitrol.
kind: template
platform: Documentatie
difficulty: gemiddeld
tech: [Testen, Documentatie]
tags: [oefenopdracht, testplan, testgevallen, acceptatie, uitrol, kwaliteit]
wp: [B1-K2-W2]
status: general
source: ISTQB | https://www.istqb.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je stelt een testplan op waarmee een beheerder en de opdrachtgever kunnen vaststellen of een nieuwe applicatie mag worden opgeleverd.

## Voorbereiding

Casus: een urenregistratie-applicatie wordt uitgerold op een intern webplatform met aanmelding via het bedrijfsaccount. Je hebt de wensen van de opdrachtgever en de beschrijving van de testomgeving.

## Opdracht

1. Beschrijf de scope: wat wordt getest en wat niet.
2. Schrijf per functie een testgeval met een uitgangssituatie, stappen en verwacht resultaat.
3. Voeg een kolom Resultaat toe met de waarden geslaagd, mislukt of niet getest.
4. Leg acceptatiecriteria vast, bijvoorbeeld: alle testgevallen met prioriteit hoog zijn geslaagd en er staan geen open fouten met ernst kritiek.

| Nr | Testgeval | Stappen | Verwacht resultaat | Prioriteit |
|---|---|---|---|---|
| T1 | Aanmelden | Open de URL, meld aan met een testaccount | Startpagina verschijnt met de naam van de gebruiker | Hoog |
| T2 | Uren invoeren | Voer 8 uur in voor vandaag, sla op | Melding "opgeslagen" en uren zichtbaar in het overzicht | Hoog |
| T3 | Foutieve invoer | Voer 30 uur in voor één dag | Foutmelding, niets opgeslagen | Gemiddeld |
| T4 | Geen rechten | Open de beheerpagina als gewone gebruiker | Toegang geweigerd | Hoog |

## Controle achteraf

- Elk testgeval is uit te voeren door iemand die de applicatie niet kent.
- Het verwachte resultaat is meetbaar, niet "werkt goed".
- Er is minstens één negatieve test en één rechtentest.
- De acceptatiecriteria zijn vooraf door de opdrachtgever goedgekeurd.

---
id: oefen-ont-backupduur-wan
title: Oefenopdracht: De duur van een offsite back-up over een WAN-verbinding berekenen
category: oefenopdrachten
subcategory: capaciteit
description: Bepaal met datavolume, bandbreedte en wijzigingspercentage of het back-upvenster haalbaar is.
kind: template
platform: Documentatie of spreadsheet
difficulty: gemiddeld
tech: [Back-up, WAN, Capaciteit]
tags: [oefenopdracht, back-up, wan, bandbreedte, capaciteit, back-upvenster]
wp: [B1-K2-W1]
status: general
source: Wikipedia | https://www.wikipedia.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je berekent of een offsite back-up binnen het afgesproken venster past en wat je doet als dat niet zo is.

## Voorbereiding

Gegevens: 2 TB aan data, 5% wijzigt per dag, een internetlijn van 200 Mbit/s en een back-upvenster van 8 uur per nacht. Reken met een benutting van 70%, omdat een lijn nooit volledig beschikbaar is. Gebruik decimale eenheden (1 TB = 1.000.000 MB).

## Opdracht

1. Reken de bruikbare snelheid om: 200 Mbit/s x 0,7 = 140 Mbit/s = 17,5 MB/s (delen door 8).
2. Bereken de duur van de eerste volledige back-up: 2.000.000 MB / 17,5 MB/s = ongeveer 114.000 seconden, ruim 31 uur.
3. Bereken de dagelijkse wijziging: 5% van 2 TB = 100 GB = 100.000 MB.
4. Bereken de duur daarvan: 100.000 / 17,5 = ongeveer 5.700 seconden, ruim 1,5 uur.
5. Vergelijk met het venster van 8 uur en schrijf een conclusie.

| Situatie | Duur | Past in 8 uur? |
|---|---|---|
| Eerste volledige back-up | ongeveer 32 uur | Nee, verdeel over meerdere nachten of lever een schijf aan |
| Dagelijkse incrementele back-up | ongeveer 1,6 uur | Ja |
| Herstel van 2 TB over dezelfde lijn | ongeveer 32 uur | Dat is vaak te lang voor de hersteltijd |

## Controle achteraf

- Je hebt Mbit/s en MB/s niet door elkaar gehaald.
- De berekening gebruikt de bruikbare snelheid, niet de lijnsnelheid.
- Je hebt ook de hersteltijd benoemd en die met de afgesproken RTO vergeleken.
- Je conclusie noemt een maatregel, zoals compressie, deduplicatie of een snellere lijn.

---
id: oefen-ont-usecase-diagram
title: Oefenopdracht: Een use-casediagram maken voor een selfserviceportaal
category: oefenopdrachten
subcategory: modellering
description: Leg actoren en use-cases van een IT-selfserviceportaal vast in UML.
kind: template
platform: Diagramprogramma of PlantUML
difficulty: beginner
tech: [UML, PlantUML]
tags: [oefenopdracht, uml, use-case, diagram, actoren, selfservice]
wp: [B1-K2-W1]
status: general
source: PlantUML | https://plantuml.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je modelleert wie wat mag doen in een selfserviceportaal, zodat de functionele eisen overzichtelijk zijn.

## Voorbereiding

Casus: medewerkers kunnen in een portaal een wachtwoord resetten, een melding indienen en de status volgen. Servicedeskmedewerkers behandelen meldingen. Een beheerder beheert de kennisbankartikelen.

## Opdracht

1. Bepaal de actoren: Medewerker, Servicedeskmedewerker, Beheerder.
2. Bepaal de use-cases en geef ze een werkwoord: Wachtwoord resetten, Melding indienen, Status bekijken, Melding behandelen, Artikel beheren.
3. Teken een systeemgrens rond de use-cases en koppel elke actor aan zijn use-cases.
4. Gebruik include voor gedeeld gedrag: Wachtwoord resetten en Melding indienen vragen allebei Aanmelden.

```text
@startuml
actor Medewerker
actor Servicedeskmedewerker
actor Beheerder
rectangle Portaal {
  usecase "Wachtwoord resetten" as UC1
  usecase "Melding indienen" as UC2
  usecase "Status bekijken" as UC3
  usecase "Melding behandelen" as UC4
  usecase "Artikel beheren" as UC5
  usecase "Aanmelden" as UC6
}
Medewerker --> UC1
Medewerker --> UC2
Medewerker --> UC3
Servicedeskmedewerker --> UC4
Beheerder --> UC5
UC1 ..> UC6 : <<include>>
UC2 ..> UC6 : <<include>>
@enduml
```

## Controle achteraf

- Elke use-case heeft minstens één actor en een duidelijke naam met werkwoord.
- Actoren staan buiten de systeemgrens, use-cases erbinnen.
- Gedeeld gedrag is met include één keer getekend.
- Je kunt aan een opdrachtgever uitleggen wat het diagram wel en niet laat zien, zoals schermen en volgorde.
