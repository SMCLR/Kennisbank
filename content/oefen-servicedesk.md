---
id: oefen-sd-prioriteit-p1-p4
title: Oefenopdracht: Prioriteit bepalen van een incident (P1 tot P4)
category: oefenopdrachten
subcategory: Incidentafhandeling
description: Oefen het bepalen van de prioriteit van een incident op basis van impact en urgentie.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Prioriteitsmatrix, ITIL-incidentproces]
tags: [oefenopdracht, oefening, incident, prioriteit, impact, urgentie, servicedesk, storing]
labs: [Vijf voorbeeldmeldingen van de docent, Prioriteitsmatrix met impact en urgentie, Ticketsysteem of spreadsheet voor de oefening]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer de prioriteit van een incident bepalen door impact en urgentie samen te wegen. Je gebruikt hiervoor een vaste matrix.

## De opdracht
1. Lees de vijf meldingen die je van de docent of van een collega krijgt. Noteer per melding de impact (hoeveel gebruikers, welke bedrijfsfunctie) en de urgentie (hoe snel de schade oploopt).
2. Bepaal de prioriteit met de matrix. Hoge impact en hoge urgentie geeft P1. Lage impact en lage urgentie geeft P4.
3. Gebruik per melding dit sjabloon:

```text
Melding: ____________
Getroffen gebruikers: ____
Bedrijfsfunctie geraakt: ja / nee
Urgentie (laag/midden/hoog): ____
Prioriteit (P1-P4): ____
Motivatie (een zin): ____________
```

4. Beoordeel een melding van een enkele gebruiker met een verlopen certificaat. Is die P1? Onderbouw je antwoord.

## Beoordelingscriteria
- Impact en urgentie zijn beide onderbouwd, niet alleen geschat.
- De prioriteit volgt de matrix consequent.
- De motivatie is per melding één heldere zin.

## Verwachte uitkomst
Je hebt vijf meldingen met een onderbouwde prioriteit. Je kunt uitleggen waarom de storing van één gebruiker meestal geen P1 is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-eerste-triage-melding
title: Oefenopdracht: Eerste triage van een binnengekomen melding
category: oefenopdrachten
subcategory: Incidentafhandeling
description: Oefen de eerste beoordeling van een nieuwe melding zodat de juiste afhandelaar snel aan de slag kan.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Triage, Ticketregistratie]
tags: [oefenopdracht, oefening, triage, melding, ticket, servicedesk, classificatie, afhandeling]
labs: [Ticketsysteem met categorieen en groepen, Voorbeeldmelding over Outlook die niet start, Lijst met categorieen en doorzetgroepen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een binnengekomen melding in een paar minuten beoordelen, categoriseren en doorzetten. Dat voorkomt dat tickets wekenlang bij de verkeerde groep blijven liggen.

## De opdracht
1. Neem de melding "Mijn Outlook start niet meer op, en ik heb morgen een presentatie" en lees haar volledig door.
2. Controleer of de melding compleet is: naam, contactgegevens, foutmelding, wanneer het begon en of anderen ook last hebben.
3. Kies een categorie (bijvoorbeeld Software, Hardware of Toegang) en een groep voor doorzetten.
4. Vul het ticket aan met een korte samenvatting in één zin en noteer welke vragen je nog aan de melder stelt.

## Beoordelingscriteria
- De categorie en groep passen bij de inhoud van de melding.
- De samenvatting is kort, concreet en bruikbaar voor de volgende behandelaar.
- De vervolgvragen zijn gericht en beperkt tot wat echt nodig is.

## Verwachte uitkomst
De melding staat in de juiste categorie, heeft een heldere samenvatting en wordt binnen vijf minuten aan de juiste groep toegewezen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-escalatie-naar-tweede-lijn
title: Oefenopdracht: Escalatie naar de tweede lijn
category: oefenopdrachten
subcategory: Incidentafhandeling
description: Oefen wanneer en hoe je een incident overdraagt aan de tweede lijn, met een overdracht die niet opnieuw uitgevraagd hoeft te worden.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Escalatieprocedure, Overdrachtsnotitie]
tags: [oefenopdracht, oefening, escalatie, tweede lijn, overdracht, incident, servicedesk, kennisoverdracht]
labs: [Incident over het boekhoudpakket met notities, Escalatieprocedure naar de tweede lijn, Ticketsysteem met escalatiefunctie, Medestudent als tweede lijn]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer wanneer een incident niet meer op de eerste lijn past en hoe je de overdracht zo schrijft dat de tweede lijn direct kan verder werken.

## De opdracht
1. Lees het incident "Boekhoudpakket geeft na elke update een databasefout" en de notities van de eerste lijn. Bepaal of het binnen de eerste lijn past.
2. Controleer de standaardstappen die al zijn uitgevoerd, zoals herstarten, cache wissen en de laatste updatelog bekijken.
3. Schrijf de overdrachtsnotitie met dit schema:

```text
Samenvatting: ____
Impact en aantal getroffen gebruikers: ____
Uitgevoerde stappen met resultaat: ____
Verzoek aan tweede lijn: ____
Contact melder en beschikbaarheid: ____
```

4. Zet de escalatie in het ticket en informeer de melder over de volgende stap.

## Beoordelingscriteria
- De escalatie is gemotiveerd en gebeurt pas na de standaardstappen.
- De overdrachtsnotitie bevat alle informatie zonder dat de tweede lijn hoeft terug te vragen.
- De melder krijgt een duidelijke volgende stap en verwachting.

## Verwachte uitkomst
De tweede lijn kan het incident oppakken met een complete notitie. De melder weet wie het nu heeft en wanneer hij een update krijgt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-incident-registratie
title: Oefenopdracht: Incident registreren en koppelen aan een storingsnummer
category: oefenopdrachten
subcategory: Incidentafhandeling
description: Oefen het vastleggen van een incident in het ticketsysteem en het koppelen van losse meldingen aan één storingsnummer.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Ticketsysteem, Incidentkoppeling]
tags: [oefenopdracht, oefening, storingsnummer, registratie, koppeling, ticketsysteem, servicedesk, incident]
labs: [Ticketsysteem met incidentregistratie, Vijf voorbeeldmeldingen over het trage netwerk, Koppelfunctie voor storingsnummers]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een incident zo vastleggen dat meerdere losse meldingen aan hetzelfde probleem gekoppeld kunnen worden. Zo voorkom je dubbel werk en houd je overzicht.

## De opdracht
1. Open vijf meldingen die allemaal spreken over "het netwerk is traag op de tweede verdieping".
2. Maak één incidentrecord aan met een duidelijke titel, het tijdstip van begin en de betrokken locatie.
3. Koppel de vijf meldingen aan het incidentrecord en sluit de dubbele tickets met een verwijzing naar het hoofdincident.
4. Controleer of de melders een update krijgen over het storingsnummer.

## Beoordelingscriteria
- Het hoofdincident heeft een titel die het probleem en de locatie duidelijk maakt.
- Alle dubbele meldingen zijn gekoppeld en niet los blijven staan.
- Melders zien het storingsnummer en weten waar ze updates krijgen.

## Verwachte uitkomst
Vijf meldingen zijn gekoppeld aan één incident met een helder storingsnummer. De afhandelaar werkt op één plek.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-statusupdate-klant
title: Oefenopdracht: Statusupdate naar een klant tijdens een storing
category: oefenopdrachten
subcategory: Klantcommunicatie
description: Oefen het schrijven van een korte, eerlijke statusupdate zolang een storing nog loopt.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Statusupdate, Communicatiesjabloon]
tags: [oefenopdracht, oefening, statusupdate, klant, storing, communicatie, servicedesk, transparantie]
labs: [Fictieve storing met een lopende tijdlijn, Statusupdate-sjabloon, Medestudent als klant in rollenspel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer de klant tijdens een lopende storing op de hoogte houden. Een korte, eerlijke update voorkomt dat de klant zelf gaat bellen.

## De opdracht
1. Neem een storing die al twee uur loopt. De oorzaak is nog onbekend en de tweede lijn onderzoekt het.
2. Schrijf een statusupdate met dit sjabloon:

```text
Onderwerp: Update storing [nummer] - [dienst]
Wat we weten: ____
Wat we nu doen: ____
Volgende update om: ____
Contact bij vragen: ____
```

3. Controleer of de tekst geen technische jargon bevat en geen gok over de oorzaak.
4. Verstuur de update en noteer de verzendtijd in het ticket.

## Beoordelingscriteria
- De update bevat feiten, geen aannames over de oorzaak.
- Het tijdstip van de volgende update staat erin en wordt gehaald.
- De tekst is begrijpelijk voor iemand zonder technische achtergrond.

## Verwachte uitkomst
De klant weet waar de storing staat, wat er gebeurt en wanneer hij de volgende update krijgt. Het aantal inkomende telefoontjes daalt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-verwachtingen-hersteltijd
title: Oefenopdracht: Verwachtingen over hersteltijd communiceren
category: oefenopdrachten
subcategory: Klantcommunicatie
description: Oefen het geven van een realistische hersteltijd zonder beloftes te doen die je niet kunt waarmaken.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Verwachtingsmanagement, Hersteltijd]
tags: [oefenopdracht, oefening, hersteltijd, verwachting, klant, communicatie, servicedesk, planning]
labs: [Fictieve serverstoring met bekende oorzaak, Herstelprocedure met een tijdsbandbreedte, Agenda voor het vervolgmoment]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een hersteltijd communiceren die je kunt waarmaken. Een te optimistische belofte geeft meer ontevredenheid dan een eerlijke bandbreedte.

## De opdracht
1. Lees de situatie: een server met klantdata is uitgevallen, de oorzaak is bekend, maar de herstelprocedure duurt tussen de 90 en 180 minuten.
2. Schrijf een bericht aan de klant met een bandbreedte, niet één tijdstip.
3. Benoem wat de bandbreedte beïnvloedt, zoals een verificatiestap of een afhankelijkheid van een leverancier.
4. Plan een moment waarop je opnieuw communiceert, ook als er nog niets nieuws is.

## Beoordelingscriteria
- De opgegeven tijd is een realistische bandbreedte met een duidelijke reden.
- Er staat geen belofte in die niet valt te garanderen.
- Het vervolgmoment is concreet vastgelegd.

## Verwachte uitkomst
De klant heeft een realistisch beeld van de hersteltijd en weet wanneer hij weer hoort. Je hoeft die tijd niet later te verklaren.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-slecht-nieuws-brengen
title: Oefenopdracht: Slecht nieuws brengen aan een gebruiker
category: oefenopdrachten
subcategory: Klantcommunicatie
description: Oefen het overbrengen van een afwijzing of een langere wachttijd op een manier die duidelijk en respectvol blijft.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Gespreksstructuur, Schriftelijke communicatie]
tags: [oefenopdracht, oefening, slecht nieuws, gebruiker, empathie, communicatie, servicedesk, afwijzing]
labs: [Verzoek om beheerdersrecht als casus, Beleidsdocument met het besluit, Medestudent als medewerker in rollenspel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer slecht nieuws brengen zonder het te verbloemen en zonder de gebruiker af te schepen. Een helder bericht voorkomt een escalatie.

## De opdracht
1. Neem een verzoek van een medewerker om een extra beheerdersrecht op zijn laptop. Het verzoek is volgens beleid afgewezen omdat er een alternatief bestaat.
2. Schrijf het antwoord in deze volgorde: erkenning van het verzoek, het besluit, de reden in één zin, het alternatief.
3. Vermijd zinnen als "helaas kan niet" zonder uitleg en vermijd ook verontschuldigingen die geen verantwoordelijkheid nemen.
4. Noteer in het ticket wie het besluit heeft genomen en waar het beleid staat.

## Beoordelingscriteria
- Het besluit staat duidelijk in de tekst, niet verstopt in lange zinnen.
- De reden is feitelijk en verwijst naar beleid, niet naar persoonlijke voorkeur.
- Er is een werkbaar alternatief aangeboden.

## Verwachte uitkomst
De medewerker begrijpt het besluit, kent het alternatief en weet waar hij terechtkan. Het ticket bevat de onderbouwing voor later.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-afsluitmail-incident
title: Oefenopdracht: Afsluitbericht na een opgelost incident
category: oefenopdrachten
subcategory: Klantcommunicatie
description: Oefen het schrijven van een afsluitbericht dat de oorzaak, de oplossing en de vervolgstap helder samenvat.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Afsluitbericht, Ticketafsluiting]
tags: [oefenopdracht, oefening, afsluiting, incident, bericht, klant, servicedesk, nazorg]
labs: [Opgelost incident met behandelaarnotities, Ticketsysteem met afsluitfunctie, Mailprogramma voor het afsluitbericht]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een incident af te sluiten met een bericht dat de gebruiker laat weten wat er was, wat er is gedaan en wat hij zelf nog moet doen.

## De opdracht
1. Neem het opgeloste incident "Scanner stuurt geen pdf's meer naar de mailbox" met de notities van de behandelaar.
2. Schrijf het afsluitbericht met drie korte alinea's: wat er speelde, wat er is gedaan, wat de gebruiker nog moet controleren.
3. Voeg een vraag toe of het probleem echt opgelost is, met een termijn waarna het ticket automatisch sluit.
4. Zet de oorzaak in één regel in het ticket voor de kennisbank.

## Beoordelingscriteria
- De uitleg is in gewone taal en bevat geen onnodige technische details.
- De gebruiker weet wat hij zelf moet controleren.
- De oorzaak is in het ticket vastgelegd en niet alleen in de mail.

## Verwachte uitkomst
De gebruiker krijgt een kort, begrijpelijk afsluitbericht en kan zelf bevestigen dat het werkt. Het ticket is zonder vervolgvragen te sluiten.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-wachtwoord-reset-afstand
title: Oefenopdracht: Wachtwoord resetten via een ondersteuningssessie
category: oefenopdrachten
subcategory: Gebruikersondersteuning op afstand
description: Oefen het veilig verifiëren van een gebruiker en het resetten van een wachtwoord zonder het wachtwoord zelf te zien.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Identiteitscontrole, Self-service wachtwoordreset]
tags: [oefenopdracht, oefening, wachtwoord, reset, identiteit, verificatie, afstand, beveiliging]
labs: [Windows 10 of 11 werkstation, Testgebruikersaccount in Active Directory, Beheerconsole voor een tijdelijk wachtwoord, Self-service resetpagina van de testomgeving, Helpdesk-rollenspel met een medestudent]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een wachtwoordreset uitvoeren waarbij de identiteit eerst is vastgesteld en het wachtwoord nooit in gesprek of in een ticket verschijnt.

## De opdracht
1. Neem een gebruiker die belt en zegt dat hij het wachtwoord niet meer weet. Controleer de identiteit met de vaste verificatievragen of een terugbelprocedure op het bekende nummer.
2. Stuur de gebruiker naar de self-service resetpagina als die beschikbaar is. Vraag nooit om het oude wachtwoord.
3. Als de reset door de servicedesk moet, zet de gebruiker een tijdelijk wachtwoord in via de beheerconsole en laat hem bij de eerste login direct wijzigen.
4. Noteer in het ticket dat de verificatie is gedaan, door wie, en hoe laat.

## Beoordelingscriteria
- De identiteit is vastgesteld voordat er iets is gewijzigd.
- Er is nooit om een wachtwoord gevraagd en er staat er ook geen in het ticket.
- De verificatie en de reset zijn volledig gelogd.

## Verwachte uitkomst
De gebruiker kan weer inloggen met een eigen wachtwoord. Het ticket laat zien dat de verificatie zorgvuldig is gedaan.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-remote-sessie-toestemming
title: Oefenopdracht: Remote-sessie starten met toestemming van de gebruiker
category: oefenopdrachten
subcategory: Gebruikersondersteuning op afstand
description: Oefen het starten van een externe ondersteuningssessie waarbij de gebruiker vooraf toestemt en het zelf kan afbreken.
kind: template
platform: Windows 10/11
difficulty: beginner
tech: [Remote-ondersteuning, Toestemmingsvastlegging]
tags: [oefenopdracht, oefening, remote, sessie, toestemming, afstand, ondersteuning, privacy]
labs: [Windows 10 of 11 client VM, Remote-ondersteuningsprogramma, Testgebruiker die toestemming geeft, Helpdesk-rollenspel met een medestudent]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een remote-sessie starten op een manier die de gebruiker controle geeft. De gebruiker moet altijd weten wat er gebeurt en kunnen meekijken.

## De opdracht
1. Bel de gebruiker en leg uit waarom een remote-sessie nodig is en welk resultaat je verwacht.
2. Laat de gebruiker de sessie zelf goedkeuren via het ondersteuningsprogramma. Start nooit een sessie zonder die toestemming.
3. Leg uit dat de gebruiker de sessie op elk moment kan beëindigen. Laat hem dat één keer demonstreren.
4. Noteer in het ticket de tijd van toestemming en welke taken je hebt uitgevoerd. Sluit de sessie direct na afronding.

## Beoordelingscriteria
- De gebruiker heeft expliciet toestemming gegeven voordat de sessie begon.
- De gebruiker weet hoe hij de sessie kan beëindigen.
- Het ticket bevat een tijdlijn van de uitgevoerde handelingen.

## Verwachte uitkomst
De remote-sessie is met toestemming gestart, beperkt gehouden en netjes afgesloten. De gebruiker voelt zich serieus genomen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-printer-koppelen-afstand
title: Oefenopdracht: Printer koppelen op afstand
category: oefenopdrachten
subcategory: Gebruikersondersteuning op afstand
description: Oefen het op afstand koppelen van een netwerkprinter aan een Windows-werkstation en het controleren van de testpagina.
kind: template
platform: Windows 10/11
difficulty: gemiddeld
tech: [Netwerkprinter, Printerbeheer]
tags: [oefenopdracht, oefening, printer, netwerk, windows, afstand, driver, ondersteuning]
labs: [Windows 10 of 11 client VM, Netwerkprinter of printersimulatie, Beheerconsole met printerstatus, Goedgekeurd printerdriverpakket, Testdocument om af te drukken]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een netwerkprinter op afstand koppelen en testen. Dit is een veelvoorkomende ondersteuningsvraag die je snel kunt afronden.

## De opdracht
1. Controleer in de beheerconsole of de printer online is en welk IP-adres of welke naam hij heeft.
2. Open op het werkstation de printerinstellingen en voeg de printer toe via het netwerkpad. Kies de juiste driver die het beheer heeft aangeleverd.
3. Stel de printer in als standaardprinter alleen als de gebruiker daarom vraagt.
4. Print een testpagina en vraag de gebruiker om een testdocument af te drukken.

## Beoordelingscriteria
- De printer is via het juiste netwerkpad en met de goedgekeurde driver toegevoegd.
- De testpagina is succesvol afgedrukt en de gebruiker bevestigt dat.
- Instellingen zijn niet gewijzigd zonder vraag van de gebruiker.

## Verwachte uitkomst
De printer staat op het werkstation en drukt af. De gebruiker weet welke printer hij moet kiezen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-vpn-verbinding-afstand
title: Oefenopdracht: VPN-verbinding controleren op afstand
category: oefenopdrachten
subcategory: Gebruikersondersteuning op afstand
description: Oefen het systematisch controleren van een mislukte VPN-verbinding vanaf de werkplek van de gebruiker.
kind: template
platform: Windows 10/11
difficulty: gevorderd
tech: [VPN-client, Logbestanden]
tags: [oefenopdracht, oefening, vpn, verbinding, logging, netwerk, afstand, diagnose]
labs: [Windows 10 of 11 client VM, VPN-client met logbestand, VPN-serveradres van de testomgeving, Werkende internetverbinding op de werkplek]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een VPN-probleem stap voor stap uitsluiten, van de lokale internetverbinding tot de VPN-client zelf. Zo voorkom je dat je willekeurige instellingen aanpast.

## De opdracht
1. Vraag de gebruiker de exacte foutmelding en het tijdstip van de laatste geslaagde verbinding.
2. Controleer of de gebruiker gewoon internet heeft en of de VPN-client de juiste serveradres gebruikt.
3. Bekijk het VPN-logbestand op de werkplek en noteer de eerste foutregel met tijd en code.
4. Herstel alleen wat je zeker weet. Als de client opnieuw geïnstalleerd moet worden, overleg dat eerst met de tweede lijn.

## Beoordelingscriteria
- De diagnose volgt een logische volgorde van laag naar hoog.
- De eerste foutregel is letterlijk vastgelegd in het ticket.
- Er zijn geen wijzigingen gedaan zonder akkoord of bekende reden.

## Verwachte uitkomst
Je weet of het probleem bij de internetverbinding, de client of het serveradres ligt. Het ticket bevat de foutregel zodat de tweede lijn direct verder kan.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-kennisbankartikel-schrijven
title: Oefenopdracht: Een kennisbankartikel schrijven van een opgelost probleem
category: oefenopdrachten
subcategory: Problemen en kennisbank
description: Oefen het omzetten van een opgelost ticket in een herbruikbaar kennisbankartikel dat collega's zelfstandig kunnen volgen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Kennisbankstructuur, Schrijfrichtlijnen]
tags: [oefenopdracht, oefening, kennisbank, artikel, documentatie, ticket, servicedesk, herbruikbaar]
labs: [Opgelost ticket over een printerprobleem, Kennisbanksjabloon of wiki, Ticketsysteem met koppelfunctie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een opgelost ticket omzetten naar een kennisbankartikel. Een goed artikel bespaart collega's veel tijd bij dezelfde vraag.

## De opdracht
1. Neem een opgelost ticket over een printer die na een update niet meer werkt en de driver moest worden teruggezet.
2. Schrijf het artikel met deze opbouw:

```text
Titel: ____
Symptoom (zoals de gebruiker het ziet): ____
Oorzaak (in één zin): ____
Oplossing in genummerde stappen: ____
Wanneer dit niet werkt: ____
```

3. Controleer of elke stap één handeling beschrijft en dat de titel met het symptoom begint.
4. Koppel het artikel aan het oorspronkelijke ticket en zet de status op concept.

## Beoordelingscriteria
- De titel is een symptoom dat zoekbaar is voor de gebruiker.
- Elke stap is één handeling en kan zonder aanvullende uitleg worden gevolgd.
- Er staat een duidelijke sectie voor wanneer de oplossing niet werkt.

## Verwachte uitkomst
Er ligt een concept-artikel klaar dat een collega zonder jouw hulp kan volgen. Het artikel is gekoppeld aan het ticket.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-terugkerend-probleem-herkennen
title: Oefenopdracht: Terugkerende problemen herkennen en koppelen
category: oefenopdrachten
subcategory: Problemen en kennisbank
description: Oefen het herkennen van een patroon in losse tickets en het koppelen daarvan aan één problem record.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Trendanalyse, Problemrecord]
tags: [oefenopdracht, oefening, terugkerend, patroon, problem, trend, servicedesk, analyse]
labs: [Export van dertig dagen aan tickets, Spreadsheet of ticketrapportage, Problemrecord-sjabloon]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een patroon zien in tickets die los van elkaar lijken. Zo voorkom je dat dezelfde storing elke week opnieuw als nieuw incident binnenkomt.

## De opdracht
1. Neem een export van de laatste dertig dagen met tickets over de vpn-verbinding en de printer. Sorteer op categorie en locatie.
2. Zoek naar herhaling: dezelfde foutcode, dezelfde afdeling, dezelfde tijd van de dag of dezelfde update.
3. Maak een problemrecord aan voor het patroon dat minstens drie keer voorkomt. Koppel de losse tickets eraan.
4. Schrijf in één zin een vermoedelijke oorzaak en een vraag aan de tweede lijn om die te bevestigen.

## Beoordelingscriteria
- Het patroon is onderbouwd met minstens drie concrete voorbeelden.
- Het problemrecord bevat een vermoedelijke oorzaak als hypothese en niet als feit.
- De gekoppelde tickets zijn allemaal aan het problemrecord verbonden.

## Verwachte uitkomst
Er is een problemrecord met een onderbouwd patroon en een gerichte vraag aan de tweede lijn. Losse meldingen worden voortaan gekoppeld in plaats van herhaald.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-root-cause-analyse
title: Oefenopdracht: Root cause analyse met de vijf-waaromvraag
category: oefenopdrachten
subcategory: Problemen en kennisbank
description: Oefen het stap voor stap achterhalen van de werkelijke oorzaak van een storing met de vijf-waaromvraag.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Vijf-waaromvraag, Problem management]
tags: [oefenopdracht, oefening, root cause, oorzaak, analyse, problem management, servicedesk, verbetering]
labs: [Storingsbeschrijving van het klantportaal, Vijf-waaromschema, Toegang tot de serverlogs van het portaal, Problemrecord voor het verbeteroverleg]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer de oorzaak van een terugkerende storing vinden in plaats van alleen het symptoom te bestrijden. Een oplossing die de oorzaak raakt, voorkomt een tweede melding.

## De opdracht
1. Neem de storing "Het klantportaal is elke ochtend tussen 08.00 en 08.15 uur onbereikbaar."
2. Vraag bij elke stap waarom het gebeurt en schrijf het antwoord op. Stop pas als je een beheersbare oorzaak hebt bereikt.
3. Gebruik dit schema:

```text
Waarom 1: ____
Waarom 2: ____
Waarom 3: ____
Waarom 4: ____
Waarom 5 (oorzaak): ____
```

4. Stel één verbetering voor die de oorzaak aanpakt en geen tijdelijke omweg is. Zet die in het problemrecord.

## Beoordelingscriteria
- Elke stap is een echte vervolgvraag op het vorige antwoord.
- De gevonden oorzaak is beheersbaar en niet "de gebruikers" of "de leverancier".
- De voorgestelde verbetering pakt de oorzaak aan, niet alleen het symptoom.

## Verwachte uitkomst
Je hebt een onderbouwde oorzaak en een concrete verbetering. Het problemrecord is klaar voor bespreking in het verbeteroverleg.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-zoekopdracht-kennisbank
title: Oefenopdracht: Kennisbank doorzoeken en resultaten beoordelen
category: oefenopdrachten
subcategory: Problemen en kennisbank
description: Oefen het effectief zoeken in de kennisbank en het beoordelen of een gevonden artikel bij de situatie past.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Zoektermen, Relevantiebeoordeling]
tags: [oefenopdracht, oefening, zoeken, kennisbank, relevantie, zoektermen, servicedesk, artikel]
labs: [Kennisbank met zoekfunctie, Casus over Outlook die steeds om een wachtwoord vraagt, Lijst met zoektermen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer snel het juiste artikel vinden en te beoordelen of het past. Een artikel dat op zoekwoord lijkt te passen, past niet altijd op de situatie.

## De opdracht
1. Zoek in de kennisbank naar het probleem "Outlook vraagt steeds om een wachtwoord" met minstens drie verschillende zoektermen.
2. Noteer per zoekterm het aantal resultaten en de titel van de eerste drie artikelen.
3. Beoordeel per artikel of het besturingssysteem, de versie en het symptoom overeenkomen met de melding.
4. Kies het beste artikel en noteer waarom de andere afvallen.

## Beoordelingscriteria
- Er zijn minstens drie zoektermen gebruikt en de resultaten zijn genoteerd.
- Het gekozen artikel komt overeen met versie en symptoom.
- De afwijzing van andere artikelen is onderbouwd.

## Verwachte uitkomst
Je vindt het passende artikel binnen een paar minuten en weet waarom het past. Je kunt die redenering aan een collega uitleggen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-rfc-opstellen
title: Oefenopdracht: Een request for change opstellen
category: oefenopdrachten
subcategory: Change-management
description: Oefen het opstellen van een complete request for change met doel, reikwijdte, planning en impact.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Request for change, Impactanalyse]
tags: [oefenopdracht, oefening, change, rfc, wijziging, planning, servicedesk, impact]
labs: [Ticketsysteem of change-tool, RFC-sjabloon, Testdomein met Active Directory]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een wijziging zo beschrijven dat een beoordelaar in één keer snapt wat er verandert, wanneer en wat het effect is.

## De opdracht
1. Neem de wijziging "Wachtwoordbeleid wordt van 60 naar 90 dagen aangepast in de domeinomgeving."
2. Vul een request for change in met dit schema:

```text
Titel: ____
Reden van de wijziging: ____
Reikwijdte (welke systemen en gebruikers): ____
Gepland moment en duur: ____
Verwachte impact bij uitval: ____
Verantwoordelijke uitvoerder: ____
```

3. Controleer of de reikwijdte concreet is en geen vage omschrijving als "alle systemen".
4. Dien de RFC in en koppel de klasse van wijziging, bijvoorbeeld standaard of normaal.

## Beoordelingscriteria
- Reden en reikwijdte zijn concreet en niet vaag.
- Het gepland moment valt buiten de kritieke productie-uren.
- De impact bij uitval is beschreven, niet alleen de voordelen.

## Verwachte uitkomst
Er ligt een complete RFC klaar die beoordeeld kan worden zonder aanvullende vragen. De reikwijdte is helder afgebakend.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-change-risicobeoordeling
title: Oefenopdracht: Risico-inschatting van een wijziging
category: oefenopdrachten
subcategory: Change-management
description: Oefen het inschatten van het risico van een wijziging door kans en gevolg te combineren en afhankelijkheden mee te nemen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Risicomatrix, Afhankelijkheidsanalyse]
tags: [oefenopdracht, oefening, risico, change, afhankelijkheden, impact, servicedesk, beoordeling]
labs: [Risicomatrix van de organisatie, Overzicht van mailserver-afhankelijkheden, Change-kalender]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer het risico van een wijziging inschatten met een vaste matrix. Zo wordt zichtbaar welke wijzigingen extra controle nodig hebben.

## De opdracht
1. Neem de wijziging "Upgrade van de mailserver naar een nieuwere versie, uitgevoerd op een werkdag om 14.00 uur."
2. Schat de kans op een storing in (laag, midden, hoog) en het gevolg voor de organisatie (laag, midden, hoog).
3. Breng de afhankelijkheden in kaart: welke andere systemen gebruiken de mailserver, en wat gebeurt er als die uitvallen?
4. Bepaal het totaalrisico met de matrix en noteer of een extra goedkeuring nodig is.

## Beoordelingscriteria
- Kans en gevolg zijn elk apart onderbouwd.
- Afhankelijkheden zijn volledig genoemd, niet alleen het eigen systeem.
- Het totaalrisico volgt de matrix en de vervolgstap is genoemd.

## Verwachte uitkomst
Je hebt een onderbouwd risico met de benodigde goedkeuring. Het moment van uitvoering wordt op basis daarvan gekozen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-change-terugvalplan
title: Oefenopdracht: Terugvalplan (rollback) beschrijven voor een wijziging
category: oefenopdrachten
subcategory: Change-management
description: Oefen het schrijven van een terugvalplan dat binnen een afgesproken tijd uitvoerbaar is als de wijziging mislukt.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Rollback, Testomgeving]
tags: [oefenopdracht, oefening, rollback, terugvalplan, wijziging, herstel, servicedesk, risico]
labs: [Testomgeving met kopie van de database, Back-up van het databaseschema, Rollback-sjabloon, Beslisverantwoordelijke met tijdsgrens]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een terugvalplan opstellen dat echt werkt als het nodig is. Een plan dat niet getest of niet tijdig uitvoerbaar is, helpt niet.

## De opdracht
1. Neem een wijziging waarbij een database-schema wordt aangepast in de productieomgeving.
2. Beschrijf de stappen om de wijziging terug te draaien, inclusief de benodigde back-up en de volgorde van de stappen.
3. Stel een grens vast: na hoeveel minuten besluit je om terug te draaien. Leg vast wie die beslissing neemt.
4. Beschrijf hoe je het terugvalplan vooraf test, bijvoorbeeld in een testomgeving met een kopie van de data.

## Beoordelingscriteria
- Het terugvalplan heeft concrete stappen met een duidelijke volgorde.
- Er is een beslismoment met een tijdsgrens en een verantwoordelijke.
- Het plan is vooraf getest of er is een duidelijke reden waarom dat niet kan.

## Verwachte uitkomst
Er ligt een terugvalplan klaar dat binnen de afgesproken tijd uitvoerbaar is. Iedereen weet wanneer en door wie het wordt ingezet.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-sd-change-advisory-overleg
title: Oefenopdracht: Wijziging voorbereiden voor het Change Advisory Board
category: oefenopdrachten
subcategory: Change-management
description: Oefen het voorbereiden van een wijziging voor het Change Advisory Board met een beknopte samenvatting en heldere beslispunten.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Change Advisory Board, Planning van wijzigingen]
tags: [oefenopdracht, oefening, cab, wijziging, planning, besluit, servicedesk, overleg]
labs: [RFC van normale klasse, Risico-inschatting uit een eerdere oefening, Overzicht van wijzigingen in de kalender, Agenda van het CAB]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Leer een wijziging zo voorbereiden dat het board in een paar minuten een besluit kan nemen. Een slechte voorbereiding kost het board vaak een hele vergaderronde.

## De opdracht
1. Neem een RFC van normale klasse die deze week een besluit nodig heeft. Gebruik de risico-inschatting en het terugvalplan uit de eerdere oefeningen.
2. Maak een samenvatting van maximaal één pagina met deze onderdelen: doel, moment, risico, terugvalplan, gevraagde beslissing.
3. Zet de wijzigingen die in dezelfde week op hetzelfde systeem plaatsvinden in een overzicht. Benoem de conflicten.
4. Formuleer de beslispunten als vragen die met ja of nee beantwoord kunnen worden.

## Beoordelingscriteria
- De samenvatting past op één pagina en bevat alle verplichte onderdelen.
- Conflicterende wijzigingen in dezelfde periode zijn gesignaleerd.
- De beslispunten zijn eenduidig en vragen om één duidelijk besluit.

## Verwachte uitkomst
De wijziging is klaar voor het board en het besluit kan in de vergadering worden genomen. Conflicten zijn vooraf gesignaleerd.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
