---
id: oefen-net-osi-storing-indelen
title: Oefenopdracht: Netwerkstoringen indelen naar OSI-laag aan de hand van symptomen
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: Oefen het koppelen van praktijkmeldingen aan de juiste OSI-laag en het kiezen van de eerste controlestap.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [OSI-model, ping, ipconfig]
tags: [oefenopdracht, oefening, osi-model, storingzoeken, lagen, diagnose, netwerken]
labs: [Tabel of spreadsheet, Lijst met zes storingsmeldingen, Schema van het OSI-model]
wp: [B1-K1-W2]
status: unverified
---
## Doel
Je leert een melding van een gebruiker vertalen naar een laag van het OSI-model, zodat je de eerste controle gericht kiest en niet willekeurig zoekt.

## De opdracht
1. Maak een tabel met de kolommen Melding, Laag, Reden en Eerste controle.
2. Deel elke melding in bij een laag (1 tot en met 7) en schrijf in één zin waarom.
3. Kies per melding één eerste controlestap, bijvoorbeeld een kabel, een commando of een instelling.

Meldingen:

```text
A. De netwerkkabel zit los en het lampje van de poort is uit.
B. De pc heeft het adres 169.254.12.7 gekregen.
C. Ping naar het IP-adres van de server werkt, ping naar de naam niet.
D. Alleen de ene VLAN-groep bereikt de printer niet; andere VLAN's wel.
E. De website laadt, maar het certificaat geeft een waarschuwing.
F. Twee pc's hebben hetzelfde IP-adres en verliezen steeds de verbinding.
```

Voorbeeld van een uitgewerkte regel:

```text
Melding | Laag | Reden                        | Eerste controle
A       | 1    | Fysieke verbinding ontbreekt | Kabel en poort controleren
```

4. Noem bij elke melding één commando dat je gebruikt, zoals ipconfig /all, ping of nslookup.

## Beoordelingscriteria
- Elke melding staat bij een logische laag met een korte motivering.
- De eerste controle begint op de laag van het symptoom of lager.
- Je gebruikt alleen commando's die bij de melding passen.

## Verwachte uitkomst
Je hebt een tabel met zes ingedeelde storingen. Meestal komt A op laag 1, D en F op laag 2 of 3, B en C op laag 3 of 7 en E op laag 6 of 7. Er is soms meer dan één verdedigbaar antwoord, als je het maar kunt onderbouwen.

## Controle achteraf
Vergelijk je indeling met een klasgenoot. Leg bij elk verschil uit welk symptoom jouw keuze bepaalt. Controleer of je bij elke melding eerst de laagste waarschijnlijke laag hebt onderzocht.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-dig-recordtypen
title: Oefenopdracht: MX-, TXT- en CNAME-records van een domein opvragen met dig
category: oefenopdrachten
subcategory: DNS en DHCP
description: Oefen het opvragen van verschillende DNS-recordtypen met dig en het uitleggen waarvoor elk record dient.
kind: template
platform: Linux of macOS (dig), Windows met dig of nslookup
difficulty: gemiddeld
tech: [dig, DNS, nslookup]
tags: [oefenopdracht, oefening, dns, dig, mx-record, txt-record, cname, netwerken]
labs: [Computer met dig of nslookup, Internetverbinding, Een domeinnaam waarvoor je mag opvragen]
wp: [B1-K1-W2]
status: unverified
---
## Doel
Je leert met dig verschillende recordtypen van een domein opvragen en uit de antwoorden lezen waarvoor het domein wordt gebruikt.

## De opdracht
1. Kies een domein, bijvoorbeeld het domein van je school of een bekend bedrijf.
2. Vraag de records op:

```bash
dig example.com MX
dig example.com TXT
dig www.example.com CNAME
dig example.com NS +short
```

3. Op Windows zonder dig gebruik je nslookup:

```powershell
nslookup -type=MX example.com
nslookup -type=TXT example.com
```

4. Maak een tabel met per recordtype de gevonden waarde en wat die betekent.

```text
Type  | Waarde (voorbeeld)         | Betekenis
MX    | 10 mail.example.com.       | Mailserver; lagere waarde = hogere voorkeur
TXT   | "v=spf1 ... -all"          | Toegestane afzenders van e-mail (SPF)
CNAME | www -> webhost.example.net | Alias naar een andere naam
```

5. Zoek in de sectie ANSWER van de dig-uitvoer de TTL op en schrijf op hoeveel seconden het antwoord mag worden onthouden.

## Beoordelingscriteria
- Je gebruikt per recordtype het juiste commando.
- Je leest de waarde uit de ANSWER-sectie en niet uit de vraag.
- Je legt uit dat een CNAME niet naast andere records met dezelfde naam hoort te staan en dat MX naar een naam wijst, niet naar een IP-adres.

## Verwachte uitkomst
Een tabel met minstens vier recordtypen, de TTL's en een korte conclusie: welke mailprovider het domein gebruikt en welke naamservers het beheren. Heeft een domein geen CNAME, dan staat er geen ANSWER-sectie; noteer dat als bevinding.

## Controle achteraf
Herhaal één opvraging met een andere resolver, bijvoorbeeld dig @1.1.1.1 example.com MX, en vergelijk de antwoorden. Verschillen duiden meestal op een cache of een recente wijziging.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-net-patchlijst-documenteren
title: Oefenopdracht: Patchpanel en switchpoorten vastleggen in een poortlijst
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: Oefen het traceren van aansluitingen in een patchkast en het vastleggen van wandcontactdoos, switchpoort en VLAN in een poortlijst.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Patchpanel, Switch, VLAN]
tags: [oefenopdracht, oefening, patchpanel, poortlijst, documentatie, switchpoort, vlan, netwerken]
labs: [Patchkast of tekening ervan, Spreadsheet, Labelprinter of stickers, Toegang tot de switchconfiguratie]
wp: [B1-K1-W3]
status: unverified
---
## Doel
Je leert een patchkast zo vastleggen dat een collega bij een storing in een minuut kan zien welke wandcontactdoos op welke switchpoort zit.

## De opdracht
1. Kies een patchkast (of een tekening) met een patchpanel van 24 poorten en een switch van 24 poorten.
2. Nummer de poorten van het patchpanel en geef elke wandcontactdoos een label, bijvoorbeeld 1.14.03 voor verdieping 1, ruimte 14, doos 03.
3. Volg elke patchkabel van patchpanel naar switch. Noteer de switchpoort, bijvoorbeeld Gi1/0/7.
4. Lees het VLAN van de poort uit de switch, bijvoorbeeld met het commando show vlan brief (Cisco) of in de webinterface.
5. Leg alles vast in een tabel:

```text
Patchpoort | Wandcontactdoos | Ruimte        | Switchpoort | VLAN | Opmerking
1          | 1.14.03         | Werkplek A    | Gi1/0/7     | 10   | -
2          | 1.14.04         | Printer       | Gi1/0/8     | 20   | Vast IP
3          | -               | Niet in gebruik | -         | -    | Niet gepatcht
```

6. Voeg een tweede tabel toe met per switchpoort de status (in gebruik, vrij, uitgeschakeld).

## Beoordelingscriteria
- Elke patchpoort heeft precies één regel en geen dubbele switchpoorten.
- Labels op papier, in de tabel en op de kast komen overeen.
- Niet-gebruikte poorten zijn als vrij of uitgeschakeld gemarkeerd.

## Verwachte uitkomst
Een poortlijst waarmee je een wandcontactdoos kunt terugvinden zonder kabels te volgen. Noteer ook de datum van opname, want een poortlijst veroudert snel.

## Controle achteraf
Kies drie willekeurige regels en controleer ze in de praktijk: steek een testapparaat in de wandcontactdoos en kijk of de bijbehorende switchpoort op link staat. Corrigeer fouten direct in de lijst.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-eisen-functioneel-nietfunctioneel
title: Oefenopdracht: Eisen indelen in functioneel en niet-functioneel voor een reserveringssysteem
category: oefenopdrachten
subcategory: Eisen en analyse
description: Oefen het omzetten van klantwensen naar eenduidige eisen en het indelen in functionele en niet-functionele eisen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Eisenanalyse, MoSCoW]
tags: [oefenopdracht, oefening, eisen, functioneel, niet-functioneel, moscow, ontwerp]
labs: [Tekstverwerker of spreadsheet, Lijst met klantwensen]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert vage wensen omzetten in meetbare eisen en die correct indelen, zodat een ontwerp later toetsbaar is.

## De opdracht
Een sportschool wil een reserveringssysteem voor groepslessen. Klantwensen:

```text
1. Leden moeten een les kunnen boeken.
2. Het moet snel werken.
3. Een les heeft maximaal 20 deelnemers.
4. Alleen leden mogen boeken.
5. Het systeem moet bijna altijd beschikbaar zijn.
6. Medewerkers kunnen lessen aanmaken en annuleren.
7. Een boeking moet binnen 2 seconden bevestigd zijn.
```

1. Herschrijf elke wens als eis in de vorm: Het systeem moet ... Maak vage woorden (snel, bijna altijd) meetbaar, bijvoorbeeld 99,5 procent beschikbaarheid tijdens openingstijden.
2. Deel elke eis in als functioneel (wat doet het systeem) of niet-functioneel (hoe goed doet het dat, zoals prestatie, beveiliging, beschikbaarheid).
3. Geef elke eis een nummer en een MoSCoW-prioriteit (Must, Should, Could, Won't).
4. Leg de eisen vast in een tabel:

```text
Nr   | Eis                                   | Type            | Prioriteit
F-01 | Een lid kan een les boeken            | Functioneel     | Must
N-01 | Een boeking is binnen 2 s bevestigd   | Niet-functioneel| Should
```

## Beoordelingscriteria
- Elke eis bevat één onderwerp en is toetsbaar.
- Vage termen zijn vervangen door getallen of grenzen.
- De indeling klopt: wens 1, 3 en 6 zijn meestal functioneel, wens 2, 5 en 7 niet-functioneel, wens 4 raakt beveiliging.

## Verwachte uitkomst
Een eisenlijst met nummers, type en prioriteit die de klant kan goedkeuren.

## Controle achteraf
Test elke eis met de vraag: kan een tester met ja of nee zeggen of de eis is gehaald? Zo niet, herschrijf de eis.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-risicomatrix-serverruimte
title: Oefenopdracht: Een risicomatrix met kans en impact opstellen voor een serverruimte
category: oefenopdrachten
subcategory: Risico en continuïteit
description: Oefen het scoren van risico's voor een serverruimte op kans en impact en het kiezen van passende maatregelen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Risicoanalyse, Spreadsheet]
tags: [oefenopdracht, oefening, risicomatrix, kans, impact, serverruimte, maatregelen, ontwerp]
labs: [Spreadsheet, Beschrijving van een serverruimte, Lijst met risico's]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert risico's vergelijkbaar maken met een score voor kans en impact en op basis daarvan bepalen welke maatregel eerst nodig is.

## De opdracht
1. Beschrijf een fictieve serverruimte: kelder, één airco, één stroomgroep, geen brandmelder.
2. Werk met een schaal van 1 tot 5 voor kans en 1 tot 5 voor impact. Risicoscore = kans x impact.
3. Scoor deze risico's en voeg er twee eigen toe:

```text
Risico            | Kans | Impact | Score | Maatregel
Brand             | 2    | 5      | 10    | Brandmelder, blusgas
Wateroverlast     | 3    | 4      | 12    | Waterdetectie, servers hoger plaatsen
Stroomuitval      | 4    | 4      | 16    | UPS en tweede stroomgroep
Airco-uitval      | 3    | 3      | 9     | Temperatuuralarm, tweede unit
Inbraak           | 2    | 4      | 8     | Toegangscontrole, logboek
```

4. Maak een tabel van 5 bij 5 met kans op de ene as en impact op de andere. Kleur scores 1 tot 5 groen, 6 tot 12 geel en 13 tot 25 rood.
5. Kies bij elk risico: verminderen, overdragen (verzekeren), accepteren of vermijden.
6. Bereken de score na de maatregel (restrisico).

## Beoordelingscriteria
- De scores zijn gemotiveerd, bijvoorbeeld met een eerder incident of een schatting.
- Elke rode score heeft een maatregel die kans of impact echt verlaagt.
- Het restrisico is lager dan het oorspronkelijke risico en is opnieuw getoetst.

## Verwachte uitkomst
Een risicomatrix met gekleurde scores, een maatregelenlijst op volgorde van score en een lijst van geaccepteerde restrisico's.

## Controle achteraf
Laat een klasgenoot twee scores heroverwegen. Verschillen van meer dan twee punten betekenen meestal dat de schaal niet duidelijk is beschreven. Leg bij elk niveau vast wat het betekent, bijvoorbeeld impact 5 is meer dan een dag stilstand.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-datastroomdiagram-webshop
title: Oefenopdracht: Een gegevensstroomdiagram tekenen voor een webshop
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: Oefen het tekenen van een gegevensstroomdiagram met processen, gegevensopslag en externe partijen voor een webshop.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [draw.io, Gegevensstroomdiagram]
tags: [oefenopdracht, oefening, dfd, gegevensstroom, webshop, gegevensopslag, documentatie, ontwerp]
labs: [Tekenprogramma of diagramtool, Beschrijving van de webshop]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert zien welke gegevens waar naartoe stromen in een systeem, en welke processen en opslagplaatsen daarbij horen.

## De opdracht
Een webshop verkoopt boeken. De klant bestelt, betaalt via een betaaldienst en de bestelling gaat naar een magazijn dat verzendt via een vervoerder.

1. Teken de externe partijen als rechthoek: Klant, Betaaldienst, Magazijn, Vervoerder.
2. Teken de processen als afgeronde vorm: 1 Bestelling opnemen, 2 Betaling verwerken, 3 Order doorgeven, 4 Verzending bevestigen.
3. Teken de gegevensopslag als open rechthoek: D1 Klanten, D2 Bestellingen, D3 Voorraad.
4. Teken pijlen met een naam van de gegevens, bijvoorbeeld bestelgegevens, betaalopdracht, betaalbevestiging, pakbon, trackingcode.
5. Controleer de regels:

```text
- Elke pijl heeft een naam en een richting.
- Gegevens gaan nooit rechtstreeks van opslag naar opslag.
- Een extern persoon of systeem praat alleen met een proces.
- Elk proces heeft minstens één inkomende en één uitgaande stroom.
```

6. Markeer waar persoonsgegevens stromen (naam, adres, betaalgegevens).

## Beoordelingscriteria
- Het diagram bevat geen stroom die van een opslag direct naar een externe partij loopt.
- Namen van gegevensstromen zijn zelfstandige naamwoorden, geen werkwoorden.
- De plekken met persoonsgegevens zijn gemarkeerd.

## Verwachte uitkomst
Een diagram op één pagina waarmee je kunt uitleggen waar klantgegevens worden opgeslagen en met welke partijen ze worden gedeeld.

## Controle achteraf
Volg één bestelling van begin tot eind over de pijlen. Komt die bij elke stap logisch uit, dan klopt het diagram. Staat een gegeven nergens als opgeslagen terwijl het later nodig is, dan mist er een opslag.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-sla-opstellen
title: Oefenopdracht: Een SLA met meetbare servicenormen opstellen voor een interne dienst
category: oefenopdrachten
subcategory: Servicebeheer en afspraken
description: Oefen het formuleren van beschikbaarheid, reactietijden, servicevensters en rapportage-afspraken in een SLA voor een interne dienst.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SLA, ITIL]
tags: [oefenopdracht, oefening, sla, servicenormen, beschikbaarheid, reactietijd, servicevenster, ontwerp]
labs: [Tekstverwerker, Beschrijving van de dienst, Lijst met gebruikersgroepen]
wp: [B1-K3-W1]
status: unverified
---
## Doel
Je leert afspraken tussen IT-afdeling en gebruikers zo opschrijven dat je later kunt meten of ze zijn nagekomen.

## De opdracht
Kies een interne dienst, bijvoorbeeld e-mail, de bestandsserver of het ticketsysteem. Stel een SLA van twee pagina's op met deze onderdelen:

1. Dienstomschrijving en wie de dienst mag gebruiken.
2. Servicetijden en servicevenster, bijvoorbeeld ondersteuning op werkdagen van 08.00 tot 17.30 uur en gepland onderhoud op zondag van 06.00 tot 08.00 uur.
3. Beschikbaarheid, gemeten per maand, en hoe je de meting berekent:

```text
Beschikbaarheid % = (afgesproken tijd - uitvaltijd) / afgesproken tijd x 100
Geplande onderhoudstijd telt niet mee als uitvaltijd.
```

4. Reactie- en oplostijden per prioriteit:

```text
Prioriteit | Voorbeeld              | Reactie  | Oplossing
1 Kritiek  | Dienst volledig uit    | 30 min   | 4 uur
2 Hoog     | Groep gebruikers geraakt | 1 uur  | 8 uur
3 Normaal  | Eén gebruiker          | 4 uur    | 3 werkdagen
```

5. Rapportage: wie levert welk overzicht, hoe vaak en aan wie, bijvoorbeeld een maandrapport met beschikbaarheid en aantal incidenten.
6. Uitsluitingen en verantwoordelijkheden van de gebruiker, en wat er gebeurt als een norm niet wordt gehaald.

## Beoordelingscriteria
- Elke norm bevat een getal, een eenheid en een meetmethode.
- Reactietijd en oplostijd zijn gescheiden.
- Uitsluitingen, zoals gepland onderhoud, zijn uitdrukkelijk benoemd.

## Verwachte uitkomst
Een SLA die de gebruiker en de beheerder beiden kunnen toetsen zonder discussie over wat er bedoeld werd.

## Controle achteraf
Verzin een storing van 3 uur op een dag en reken de maandelijkse beschikbaarheid uit. Haalt de dienst de norm nog? Zo niet, is de norm dan realistisch voor de gekozen techniek?

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-beschikbaarheid-keten
title: Oefenopdracht: De totale beschikbaarheid van een keten van componenten berekenen
category: oefenopdrachten
subcategory: Risico en continuïteit
description: Oefen het berekenen van seriële en parallelle beschikbaarheid en het omrekenen van een percentage naar downtime per jaar.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Beschikbaarheid, Rekenmachine]
tags: [oefenopdracht, oefening, beschikbaarheid, serieel, parallel, downtime, redundantie, ontwerp]
labs: [Rekenmachine of spreadsheet, Schema van de keten]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert dat een keten van componenten minder beschikbaar is dan het zwakste onderdeel en dat redundantie dit verbetert.

## De opdracht
Een webapplicatie bestaat uit: firewall (99,9 procent), webserver (99,5 procent), databaseserver (99,5 procent) en opslag (99,9 procent).

Formules:

```text
Serieel:   A = A1 x A2 x A3 ...
Parallel:  A = 1 - (1 - A1) x (1 - A2)
Downtime per jaar = (1 - A) x 8760 uur
```

1. Reken de totale beschikbaarheid uit als alle vier componenten in serie staan. Reken met fracties (0,999 en niet 99,9).
2. Reken de downtime per jaar uit in uren en minuten.
3. Voeg een tweede webserver toe die parallel werkt (zelfde 99,5 procent). Bereken de beschikbaarheid van het webserverdeel en daarna de nieuwe totaalbeschikbaarheid.
4. Doe hetzelfde met een tweede databaseserver. Welke aanpassing levert de meeste winst op?
5. Vul een tabel in:

```text
Situatie              | Beschikbaarheid | Downtime per jaar
Alles serieel         |                 |
Dubbele webserver     |                 |
Dubbele web en database |               |
```

## Beoordelingscriteria
- Seriële componenten worden vermenigvuldigd en parallelle componenten met de 1-min-formule berekend.
- De downtime is correct omgerekend, bijvoorbeeld 99,9 procent is ongeveer 8,76 uur per jaar.
- Je benoemt dat de formule onafhankelijke storingen aanneemt en dat een gedeelde stroomvoorziening of switch de berekening verzwakt.

## Verwachte uitkomst
Seriële uitkomst ongeveer 0,9880 (98,8 procent, rond de 105 uur downtime per jaar). Met alleen een dubbele webserver is dat ongeveer 99,3 procent. Met dubbele webserver en dubbele database stijgt het naar ongeveer 99,8 procent (circa 18 uur per jaar). Webserver en database zijn even zwak, dus elk dubbel uitvoeren levert ongeveer evenveel winst op.

## Controle achteraf
Controleer je berekening met een tweede methode: bereken de downtime per component in uren en tel op als schatting. Wijkt de uitkomst sterk af, controleer dan of je fracties hebt gebruikt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-migratieplan-fileserver
title: Oefenopdracht: Een migratieplan maken voor een fileserver naar SharePoint
category: oefenopdrachten
subcategory: Migratie en overdracht
description: Oefen het beschrijven van inventarisatie, fasering, communicatie en terugvalmogelijkheden bij een migratie van een fileserver naar SharePoint.
kind: template
platform: Windows Server, Microsoft 365
difficulty: gevorderd
tech: [SharePoint, Fileserver, Migratie]
tags: [oefenopdracht, oefening, migratieplan, fileserver, sharepoint, fasering, terugval, ontwerp]
labs: [Tekstverwerker, Voorbeeldstructuur van een bestandsserver, Lijst met afdelingen]
wp: [B1-K3-W2]
status: unverified
---
## Doel
Je leert een migratie opzetten in logische fasen met duidelijke afspraken over communicatie en wat je doet als het misgaat.

## De opdracht
Een bedrijf met 80 medewerkers heeft een fileserver met 1,2 TB aan gegevens verdeeld over zes afdelingsmappen. De gegevens gaan naar SharePoint Online. Maak een plan van twee pagina's met:

1. Inventarisatie: tabel met per map grootte, aantal bestanden, laatste wijziging, eigenaar en rechten. Noteer ook zaken die problemen geven, zoals zeer lange paden, bestanden die erg groot zijn of namen met niet-toegestane tekens.
2. Doelinrichting: welke map wordt welke site of bibliotheek en wie krijgt welke rechten (groepen, geen losse gebruikers).
3. Fasering:

```text
Fase 1 Pilot        | Eén kleine afdeling, twee weken
Fase 2 Golf 1       | Afdelingen met weinig gegevens
Fase 3 Golf 2       | Grote afdelingen, buiten kantooruren
Fase 4 Afronden     | Fileserver op alleen-lezen, later afsluiten
```

4. Communicatie: wie wordt wanneer geïnformeerd, wat verandert er voor de gebruiker en waar kunnen ze terecht met vragen.
5. Terugval: de fileserver blijft ongewijzigd (alleen-lezen) tot de afdeling de nieuwe omgeving heeft goedgekeurd. Beschrijf het besluitmoment.
6. Risico's: bijvoorbeeld bestanden met macro's, gedeelde Access-databases of netwerkstations die in programma's zijn vastgelegd.

## Beoordelingscriteria
- Elke fase heeft een start- en eindcriterium.
- De terugvalmogelijkheid is concreet en er is geen moment waarop beide kanten tegelijk worden bewerkt.
- De communicatie bevat een datum en een verantwoordelijke.

## Verwachte uitkomst
Een migratieplan dat een beheerder kan uitvoeren en een afdeling kan goedkeuren, inclusief inventarisatietabel en fasering.

## Controle achteraf
Loop het plan door met de vraag: wat gebeurt er als fase 3 halverwege mislukt? Kun je terug zonder gegevensverlies? Zo niet, pas de terugval aan.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-werkplekconcept-vergelijken
title: Oefenopdracht: Werkplekconcepten vergelijken voor een afdeling
category: oefenopdrachten
subcategory: Kosten en keuzes
description: Oefen het afwegen van vaste pc, laptop en virtuele desktop op kosten, beheer en eisen van gebruikers.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Virtuele desktop, Laptop, Werkplek]
tags: [oefenopdracht, oefening, werkplek, vergelijking, vdi, laptop, kosten, beheer, ontwerp]
labs: [Spreadsheet, Beschrijving van de afdeling, Prijsindicaties van leveranciers]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert drie werkplekconcepten objectief vergelijken en een advies geven dat aansluit op de gebruikers.

## De opdracht
De afdeling Financiën heeft 25 medewerkers. Zij werken met boekhoudpakket, Excel en een webbankieromgeving. Vier medewerkers werken twee dagen per week thuis. Eén medewerker gebruikt een tweede scherm met grote dossiers. Vergelijk:

```text
A. Vaste pc met monitor
B. Laptop met docking en monitor
C. Virtuele desktop (thin client of eigen apparaat)
```

1. Zet de eisen van de gebruikers in een lijst: mobiliteit, prestaties, offline werken, beveiliging, aantal beeldschermen.
2. Maak een tabel met per concept: aanschafkosten per werkplek, levensduur, beheerinspanning, beveiliging bij diefstal, thuiswerken en afhankelijkheid van het netwerk.
3. Rekenkosten per jaar:

```text
Kosten per jaar = (aanschaf + licenties + beheer over de looptijd) / levensduur in jaren
```

4. Geef elk criterium een gewicht (1 tot 5) en elk concept een score (1 tot 5). Bereken de gewogen totaalscore.
5. Schrijf een advies van maximaal een halve pagina met de gekozen optie, de belangrijkste reden en één nadeel dat je accepteert.

## Beoordelingscriteria
- De gewichten volgen uit de eisen en niet uit persoonlijke voorkeur.
- De kostenberekening gebruikt dezelfde looptijd voor alle concepten.
- Het advies noemt een nadeel en een mogelijke oplossing, zoals een laptop met versleutelde schijf.

## Verwachte uitkomst
Een vergelijkingstabel met gewogen scores en een advies. Voor een groep met thuiswerkers is dit vaak de laptop, maar een onderbouwde andere keuze is ook goed.

## Controle achteraf
Wijzig één gewicht met twee punten en kijk of het advies verandert. Gebeurt dat, dan is je keuze gevoelig en moet je dat in het advies noemen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
