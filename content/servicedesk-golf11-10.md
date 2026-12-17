---
id: sd-swarming-vs-gelaagde-support
title: Swarming versus gelaagde ondersteuning: meldingen samen oplossen in plaats van doorzetten
category: servicedesk
subcategory: Servicedeskorganisatie
description: Legt uit hoe swarming verschilt van het klassieke 1e/2e/3e-lijnsmodel en wanneer elk model past.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL, Swarming, Gelaagde ondersteuning]
tags: [swarming, 1e lijn, 2e lijn, 3e lijn, doorzetten, samenwerking, servicedesk, overdracht]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert het verschil tussen gelaagde ondersteuning en swarming, en je kunt kiezen welk model bij een melding past.

## Gelaagde ondersteuning

Bij het klassieke model werkt een melding zich omhoog: de 1e lijn probeert het eerst, daarna volgt doorzetten naar de 2e en eventueel de 3e lijn. Elke lijn heeft eigen kennis en rechten.

Voordelen: duidelijke taakverdeling, goedkope 1e lijn voor de standaardmeldingen, en eenvoudig te sturen. Nadeel: elke overdracht kost wachttijd en informatieverlies. Een complexe melding kan zo meerdere dagen heen en weer gaan.

## Swarming

Bij swarming pakt een groep van betrokken specialisten de melding direct samen op, bijvoorbeeld via een gesprek of een gedeeld scherm. Niemand zet door; de melding blijft bij een eigenaar en de anderen komen erbij.

| Kenmerk | Gelaagd | Swarming |
| --- | --- | --- |
| Eigenaar van de melding | Wisselt per lijn | Blijft gelijk |
| Wachttijd door overdracht | Hoog | Laag |
| Bezetting van specialisten | Gespreid | Tijdelijk gebundeld |
| Past bij | Standaardmeldingen | Complexe of urgente meldingen |

## Wanneer kies je wat

1. Standaardmelding met een bekende oplossing: gelaagd, via de kennisbank.
2. Melding met hoge prioriteit of meerdere onbekende oorzaken: swarming.
3. Terugkerende swarm-onderwerpen: leg de oplossing vast zodat de 1e lijn het volgende keer zelf kan.

## Afspraken bij swarming

- Wijs een eigenaar aan die de klant te woord staat en het ticket bijwerkt.
- Beperk de groep tot de mensen die echt nodig zijn.
- Leg de oplossing en de stappen na afloop vast in het ticket.

```text
Ticket: INC-<nummer>
Eigenaar: <naam>
Swarm-deelnemers: <namen en rollen>
Oplossing: <korte omschrijving>
Kennisartikel nodig: ja / nee
```

## Controle achteraf

- Het ticket heeft een duidelijke eigenaar en een volledige logboekregel.
- De oplossing staat in het ticket en, indien herbruikbaar, in de kennisbank.
- Het team heeft bekeken of de melding de volgende keer zonder swarm kan.
- De gebruiker heeft bevestigd dat het probleem is opgelost.

---
id: sd-key-users-superusers-inzetten
title: Key-users en superusers inzetten als aanspreekpunt binnen afdelingen
category: servicedesk
subcategory: Servicedeskorganisatie
description: Beschrijft hoe key-users eenvoudige vragen opvangen en samenwerken met de servicedesk.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Key-user, Servicedesk, Gebruikersondersteuning]
tags: [key-user, superuser, aanspreekpunt, afdeling, gebruikersvragen, ondersteuning, servicedesk]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je weet hoe je collega's op afdelingen inzet als key-user, zodat eenvoudige vragen dichtbij worden opgelost en de servicedesk tijd overhoudt voor het echte werk.

## Wat is een key-user

Een key-user is een medewerker van een afdeling die iets meer weet van een applicatie of werkwijze en collega's helpt. De rol is meestal een taak naast het gewone werk, geen aparte functie in de IT-organisatie.

## Wat een key-user wel en niet doet

| Wel | Niet |
| --- | --- |
| Uitleggen hoe een functie in de applicatie werkt | Wachtwoorden resetten of rechten wijzigen |
| Eerste controle: foutmelding, bestand, scherm | Zelf configuratie van systemen aanpassen |
| Melding doorgeven met alle gegevens | Meldingen buiten de servicedesk om afhandelen |
| Nieuwe collega's inwerken | Beloven dat iets snel wordt opgelost |

## Zo richt je de samenwerking in

1. Kies per afdeling een key-user en een plaatsvervanger, en leg dit vast in een lijst.
2. Geef de key-users toegang tot de relevante kennisbankartikelen.
3. Spreek af welke vragen ze zelf beantwoorden en wanneer ze bij de servicedesk melden.
4. Houd een korte periodieke bijeenkomst om nieuwe wijzigingen en veelvoorkomende storingen door te nemen.
5. Laat de key-user bij een melding vermelden dat hij of zij al is geraadpleegd.

```text
Afdeling: <afdeling>
Key-user: <naam>   Plaatsvervanger: <naam>
Applicaties: <lijst>
Contact servicedesk: <intern nummer of portaal>
Laatst bijgewerkt: <datum>
```

## Valkuilen

- Key-users raken overbelast als het aantal vragen te groot wordt. Houd dit in de gaten.
- Zonder terugkoppeling ontstaan eigen werkwijzen die afwijken van de standaard.
- Vergeet niet de lijst bij te werken bij vertrek of functiewijziging.

## Controle achteraf

- Elke afdeling heeft een key-user en een plaatsvervanger op de lijst.
- Meldingen van key-users bevatten de stappen die al zijn geprobeerd.
- Het aantal eenvoudige meldingen per afdeling is gevolgd, zodat je het effect kunt zien.
- De afspraken over wat key-users wel en niet doen zijn bekend bij iedereen.

---
id: sd-monitoringalerts-naar-incident
title: Monitoringalerts en events omzetten naar incidenten op de servicedesk
category: servicedesk
subcategory: Servicedeskproces
description: Laat zien wanneer een monitoringmelding een incident wordt en hoe je die registreert.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, ITIL, Eventbeheer]
tags: [monitoring, alert, event, incident, registratie, servicedesk, eventbeheer, melding]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beoordeelt een monitoringmelding en maakt er alleen een incident van als dat nodig is, met genoeg gegevens voor de behandelaar.

## Event, alert en incident

Een event is een gebeurtenis die een monitoringsysteem vastlegt. Een alert is een event dat aandacht vraagt. Een incident is een verstoring van een dienst of dreigende verstoring. Niet elk alert is een incident.

| Type | Voorbeeld | Actie |
| --- | --- | --- |
| Informatie | Back-up is geslaagd | Geen |
| Waarschuwing | Schijf is voor 80 procent vol | Eventueel taak of wijzigingsverzoek |
| Uitzondering | Dienst reageert niet meer | Incident registreren |

## Stappenplan

1. Lees de melding volledig: systeem, tijdstip, ernst, meldtekst.
2. Controleer of er al een open incident is voor hetzelfde systeem en dezelfde oorzaak. Koppel dan in plaats van een nieuw ticket te maken.
3. Controleer of het een bekende storing is of dat er onderhoud loopt.
4. Beoordeel de impact: welke dienst en hoeveel gebruikers zijn geraakt of kunnen geraakt worden.
5. Maak een incident aan als de dienst is verstoord of dat bijna gebeurt.
6. Wijs toe aan de juiste groep en stel de prioriteit vast met impact en urgentie.

```text
Titel: <systeem> - <korte omschrijving van het alert>
Bron: <naam monitoringsysteem>
Tijdstip alert: <datum en tijd>
Betrokken dienst: <dienst>
Impact: <aantal gebruikers of diensten>
Originele meldtekst: <letterlijk overgenomen>
```

## Let op

- Veel alerts voor dezelfde oorzaak geven veel losse tickets. Groepeer ze onder een hoofdincident.
- Neem de meldtekst letterlijk over, zodat de 2e lijn direct kan zoeken.
- Sluit het incident niet alleen omdat het alert verdwijnt; controleer dat de dienst echt werkt.

## Controle achteraf

- Het incident bevat bron, tijdstip, impact en de letterlijke meldtekst.
- Dubbele meldingen zijn aan het hoofdincident gekoppeld.
- Alerts die geen incident werden, zijn bewust genegeerd en dat is te verantwoorden.
- Bij herhaling is een probleem- of wijzigingsverzoek aangemaakt.

---
id: sd-rol-dispatcher-coordinator
title: De rol van dispatcher of coördinator op de servicedesk
category: servicedesk
subcategory: Servicedeskorganisatie
description: Beschrijft taken van de dispatcher: wachtrij bewaken, toewijzen en voortgang bewaken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicedesk, Ticketsysteem, Toewijzing]
tags: [dispatcher, coördinator, wachtrij, toewijzen, voortgang, servicedesk, prioriteit, tickets]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je weet welke taken een dispatcher of coördinator heeft en hoe je die rol inricht, zodat meldingen niet blijven liggen.

## Taken

De dispatcher bewaakt de wachtrij, wijst nieuwe tickets toe en let op de voortgang. De rol kan een vaste functie zijn of een dagrol die wisselt tussen collega's.

| Taak | Toelichting |
| --- | --- |
| Wachtrij bewaken | Kijken naar nieuwe, niet-toegewezen en bijna verlopen tickets |
| Toewijzen | Het juiste ticket aan de juiste groep of persoon geven |
| Prioriteit controleren | Controleren of impact en urgentie kloppen |
| Voortgang bewaken | Tickets zonder update opsporen en nabellen |
| Escaleren | Bij dreigende overschrijding doorgeven aan leidinggevende |

## Werkwijze per dag

1. Begin de dag met een controle van de wachtrij op niet-toegewezen tickets.
2. Controleer tickets die binnen enkele uren hun afspraakdoel overschrijden.
3. Wijs tickets toe op basis van kennis, beschikbaarheid en prioriteit.
4. Controleer halverwege de dag tickets zonder recente update.
5. Sluit de dag af met een korte overdracht van openstaande risico's.

```text
Overdracht dispatcher
Datum: <datum>
Niet-toegewezen tickets: <aantal>
Bijna verlopen: <ticketnummers>
Bijzonderheden: <korte omschrijving>
Volgende dispatcher: <naam>
```

## Afspraken

- Leg vast welke prioriteiten de dispatcher zelf mag aanpassen.
- Zorg dat er een plaatsvervanger is bij afwezigheid.
- Een dispatcher lost zelf geen tickets op tijdens de rol, anders blijft de wachtrij onbewaakt.

## Controle achteraf

- Er zijn aan het einde van de dag geen niet-toegewezen tickets.
- Tickets zonder update zijn nagelopen en beantwoord.
- De overdracht is vastgelegd en de volgende dispatcher heeft die gelezen.
- Overschrijdingen zijn doorgegeven met een reden.

---
id: sd-ticketachterstand-verouderde-meldingen
title: Ticketachterstand en verouderde openstaande meldingen analyseren en wegwerken
category: servicedesk
subcategory: Servicedeskproces
description: Geeft een aanpak om oude openstaande tickets te sorteren, op te volgen en af te sluiten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Ticketsysteem, ITIL, Rapportage]
tags: [achterstand, verouderde tickets, openstaande meldingen, opschonen, servicedesk, opvolging, afsluiten]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je brengt een achterstand in kaart, deelt de oude tickets in en werkt ze systematisch weg, zonder meldingen onterecht te sluiten.

## Stap 1: Overzicht maken

Haal uit het ticketsysteem alle open tickets op, met aanmaakdatum, laatste wijziging, status, groep en prioriteit. Exporteer ze naar een spreadsheet als het systeem geen goede filters heeft.

| Leeftijd sinds laatste wijziging | Groep |
| --- | --- |
| Minder dan 7 dagen | Actueel |
| 7 tot 30 dagen | Aandacht |
| Meer dan 30 dagen | Verouderd |

Pas de grenzen aan op de afspraken in jouw organisatie.

## Stap 2: Oorzaak bepalen

Zoek per verouderd ticket naar de reden:

- Wacht op de gebruiker die niet reageert.
- Wacht op een leverancier of een andere afdeling.
- Vergeten of verkeerd toegewezen.
- Eigenlijk een project, wijziging of verzoek.
- Al opgelost, maar niet afgesloten.

## Stap 3: Opvolging

1. Neem contact op met de melder en vraag of het probleem nog bestaat.
2. Wijs vergeten tickets opnieuw toe.
3. Zet tickets die geen incident zijn om naar het juiste type.
4. Sluit tickets af als de melder bevestigt dat het is opgelost, of volgens de afgesproken regel na meerdere vergeefse pogingen.

```text
Beste <naam>,

Uw melding <nummer> staat nog open. Is het probleem opgelost? Zo niet, laat dan weten wat nog niet werkt.
Als wij binnen <aantal> werkdagen niets van u horen, sluiten wij de melding af.

Met vriendelijke groet,
<naam>, servicedesk
```

## Stap 4: Herhaling voorkomen

Maak een wekelijks overzicht van tickets zonder update en spreek af wie dat bewaakt. Gebruik de statussen voor wachten op klant en wachten op leverancier correct.

## Controle achteraf

- Het aantal open tickets ouder dan de afgesproken grens is afgenomen.
- Gesloten tickets hebben een reden en een contactmoment in het logboek.
- Terugkerende oorzaken zijn doorgegeven aan het team of leidinggevende.
- Een periodiek overzicht is ingepland zodat de achterstand niet terugkomt.

---
id: sd-verbeterregister-bijhouden
title: Verbetervoorstellen uit de servicedesk vastleggen in een verbeterregister
category: servicedesk
subcategory: Kwaliteit en verbetering
description: Legt uit hoe je knelpunten uit de dagelijkse praktijk structureel vastlegt en opvolgt.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Continue verbetering, ITIL, Register]
tags: [verbeterregister, verbetervoorstel, continue verbetering, knelpunt, servicedesk, opvolging, kwaliteit]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je legt knelpunten en verbeteringen uit de dagelijkse praktijk vast op een plek, zodat ze niet verloren gaan en iemand ze oppakt.

## Wat hoort erin

Alles wat het werk beter, sneller of veiliger maakt: een onduidelijk formulier, een ontbrekend kennisartikel, een terugkerende melding of een overbodige stap.

## Opbouw van het register

| Kolom | Inhoud |
| --- | --- |
| Nummer | Uniek, bijvoorbeeld VB-001 |
| Datum | Wanneer ingediend |
| Indiener | Wie heeft het gemeld |
| Beschrijving | Het knelpunt of voorstel in een paar zinnen |
| Voorbeelden | Ticketnummers die het aantonen |
| Verwachte winst | Tijd, kwaliteit of tevredenheid |
| Eigenaar | Wie pakt het op |
| Status | Nieuw, beoordeeld, ingepland, uitgevoerd, afgewezen |
| Besluit en datum | Wat is er besloten en wanneer |

## Werkwijze

1. Iedere collega kan een voorstel indienen, ook via een korte notitie.
2. Eenmaal per week of per twee weken beoordeelt het team de nieuwe voorstellen.
3. Per voorstel besluit het team: uitvoeren, onderzoeken, afwijzen of samenvoegen.
4. Geef elk uitgevoerd voorstel een eigenaar en een streefdatum.
5. Koppel resultaten terug aan de indiener.

```text
VB-<nummer> | <datum> | <indiener>
Probleem: <wat gaat er mis>
Voorbeelden: <ticketnummers>
Voorstel: <wat moet er veranderen>
Verwachte winst: <tijd of kwaliteit>
Eigenaar: <naam>   Status: nieuw
```

## Tips

- Houd beschrijvingen kort en onderbouw ze met echte tickets.
- Wijs ook af met een reden; dat houdt de bereidheid om in te dienen hoog.
- Laat het register niet uitgroeien tot een stortplaats; ruim afgeronde zaken op.

## Controle achteraf

- Elk voorstel heeft een eigenaar, een status en een besluit.
- Het team bespreekt het register op vaste momenten.
- Indieners krijgen terugkoppeling.
- Uitgevoerde verbeteringen zijn na enkele weken gecontroleerd op effect.

---
id: sd-beslisboom-belscript-opstellen
title: Beslisboom of belscript opstellen voor een veelvoorkomende melding
category: servicedesk
subcategory: Kennis en documentatie
description: Stappen om een vaste vraag- en actievolgorde te maken die elke collega kan volgen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Kennisbank, Beslisboom, Belscript]
tags: [beslisboom, belscript, script, vragenlijst, kennisbank, servicedesk, intake, standaardisatie]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een beslisboom of belscript waarmee elke collega dezelfde melding in dezelfde volgorde uitvraagt en afhandelt.

## Wanneer is het zinvol

Kies een melding die vaak voorkomt, steeds dezelfde vragen oplevert en niet afhankelijk is van veel uitzonderingen. Voorbeelden: wachtwoord vergeten, printer print niet, geen verbinding met wifi.

## Stappen

1. Verzamel de laatste tien tot twintig tickets over dit onderwerp en kijk welke vragen steeds terugkomen.
2. Schrijf het gewenste eindresultaat op: opgelost, doorzetten of meer informatie nodig.
3. Bepaal de eerste vraag. Houd die ja/nee of kort.
4. Werk elke uitkomst uit tot een volgende vraag of een actie.
5. Zet de uitkomst van elke tak vast: oplossen, doorzetten naar een groep, of afsluiten.
6. Laat een collega het script testen op een echt ticket.

## Voorbeeld

```text
Melding: Gebruiker kan niet inloggen op de computer

1. Is een foutmelding zichtbaar?
   Ja  -> noteer de tekst letterlijk, ga naar 2
   Nee -> ga naar 3
2. Staat er "wachtwoord onjuist"?
   Ja  -> controleer caps lock; nog niet opgelost: wachtwoordreset volgens procedure
   Nee -> zet door naar 2e lijn met de meldtekst
3. Werkt inloggen op een andere computer?
   Ja  -> probleem zit bij het toestel; zet door naar werkplek
   Nee -> controleer of het account is geblokkeerd
```

## Tips voor een bruikbaar script

- Gebruik gewone taal, geen jargon dat de gebruiker niet kent.
- Zet bij elke doorzetactie de groep en de gegevens die mee moeten.
- Houd het script kort; meer dan zeven stappen leidt tot omwegen.
- Zet een versienummer en datum in het document en geef het een eigenaar.

## Controle achteraf

- Een collega die het onderwerp niet kent, kan het script volgen.
- Elke tak eindigt in een duidelijke actie.
- Het script staat in de kennisbank en is gekoppeld aan het onderwerp.
- Een datum voor herziening is vastgelegd.

---
id: sd-kennisbank-zoeken-tijdens-gesprek
title: Snel en gericht zoeken in de kennisbank tijdens een gesprek
category: servicedesk
subcategory: Kennis en documentatie
description: Zoektechnieken en zoekwoorden om tijdens een lopend gesprek het juiste kennisartikel te vinden.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Kennisbank, Zoeken, Servicedesk]
tags: [kennisbank, zoeken, zoekwoorden, gesprek, foutmelding, servicedesk, kennisartikel, first contact]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je vindt tijdens een lopend gesprek snel het juiste kennisartikel, zodat de gebruiker niet lang hoeft te wachten.

## Voor het zoeken

Luister eerst naar de melding en vraag door naar drie dingen: wat doet de gebruiker, wat gebeurt er en welke foutmelding verschijnt. Zonder dit zoek je op een gok.

## Zoektechnieken

| Techniek | Voorbeeld |
| --- | --- |
| Letterlijke foutmelding | Zoek op de tekst of de foutcode zoals de gebruiker die voorleest |
| Applicatie en actie | Outlook openen, printer verbinden, VPN verbinden |
| Synoniemen | Inloggen en aanmelden, mail en e-mail, scherm en monitor |
| Korte zoekterm | Twee of drie woorden werkt beter dan een hele zin |
| Filters | Beperk op categorie, applicatie of type artikel als het systeem dat biedt |

## Stappenplan tijdens het gesprek

1. Zoek eerst op de foutmelding of foutcode.
2. Geen resultaat: zoek op applicatie en symptoom.
3. Te veel resultaten: voeg een woord toe of gebruik een filter.
4. Controleer de datum, versie en doelgroep van het gevonden artikel voordat je de stappen uitvoert.
5. Zeg tegen de gebruiker dat je de stappen opzoekt; stilte voelt langer dan het is.
6. Vind je niets, zoek kort bij een collega en leg daarna vast wat er ontbrak.

## Als het artikel ontbreekt

Noteer in het ticket welke zoektermen je hebt geprobeerd en welke oplossing je uiteindelijk gebruikte. Dien dit in als verbetering voor de kennisbank.

```text
Zoektermen geprobeerd: <lijst>
Gevonden artikel: <titel of nummer / geen>
Aanvulling nodig: <wat ontbreekt of is verouderd>
```

## Controle achteraf

- Het gebruikte kennisartikel is gekoppeld aan het ticket.
- Verouderde of onjuiste artikelen zijn gemeld bij de eigenaar.
- Ontbrekende artikelen zijn aangevraagd met de zoektermen die je gebruikte.
- De gebruiker heeft bevestigd dat de oplossing werkt.

---
id: sd-spoc-servicedesk-omzeilen
title: Gebruikers die de servicedesk omzeilen: het SPOC-principe bewaken
category: servicedesk
subcategory: Servicedeskorganisatie
description: Waarom alle vragen via één aanspreekpunt moeten lopen en hoe je directe verzoeken aan beheerders terugleidt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SPOC, ITIL, Servicedesk]
tags: [SPOC, single point of contact, omzeilen, beheerders, servicedesk, registratie, werkafspraken]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je begrijpt waarom de servicedesk het enige aanspreekpunt (Single Point of Contact, SPOC) moet zijn en hoe je omzeiling vriendelijk maar duidelijk terugleidt.

## Waarom SPOC

Als gebruikers direct een beheerder bellen of aanspreken, ontstaan onzichtbare meldingen. Dat heeft gevolgen:

- Geen registratie, dus geen overzicht van terugkerende storingen.
- Geen prioritering; de snelste beller wordt geholpen, niet de belangrijkste.
- Beheerders worden gestoord tijdens ander werk.
- Kennis blijft in het hoofd van een persoon.

## Oorzaken van omzeilen

| Oorzaak | Aanpak |
| --- | --- |
| Servicedesk is moeilijk te bereiken | Bereikbaarheid en wachttijden verbeteren |
| Gebruiker kent de beheerder persoonlijk | Duidelijke communicatie en teamafspraak |
| Eerdere ervaring met trage afhandeling | Terugkoppeling en doorlooptijd verbeteren |
| Spoed | Laat een spoedroute zien die via de servicedesk loopt |

## Wat doe je als een beheerder een direct verzoek krijgt

1. Help de gebruiker vriendelijk en zeg dat je het ticket via de servicedesk laat registreren.
2. Als het acuut is, los het op en registreer het daarna zelf of laat de servicedesk dat doen.
3. Meld de gebruiker aan bij de servicedesk met een korte uitleg waarom dat helpt.
4. Noteer het voorval, zodat patronen zichtbaar worden.

Voorbeeldtekst:

```text
Fijn dat je het meldt. Ik registreer het even bij de servicedesk, zodat het vastligt en iedereen die het later nodig heeft de oplossing kan vinden. Dat kost een minuut.
```

## Maatregelen op organisatieniveau

- Maak het telefoonnummer en het portaal overal zichtbaar.
- Spreek met beheerders af dat zij verzoeken terugleiden.
- Laat leidinggevenden de werkwijze ondersteunen.
- Meet het aantal tickets die achteraf zijn aangemaakt.

## Controle achteraf

- Verzoeken die direct bij beheerders binnenkwamen, zijn alsnog geregistreerd.
- De gebruiker weet hoe hij of zij de servicedesk bereikt.
- De oorzaak van het omzeilen is besproken in het team.
- Er is een afspraak voor spoedmeldingen en die is bekend gemaakt.

---
id: sd-melding-namens-ander-aanmelder-betrokkene
title: Melding namens een ander: aanmelder en betrokkene correct vastleggen
category: servicedesk
subcategory: Ticketregistratie
description: Hoe je registreert wie meldt en wie het probleem heeft, en waarom dat verschil telt.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Ticketregistratie, ITSM, Servicedesk]
tags: [aanmelder, betrokkene, namens, ticketregistratie, contactpersoon, melding, servicedesk, privacy]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.peoplecert.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je legt bij een melding namens een ander vast wie belt, voor wie het probleem is en wie de terugkoppeling krijgt.

## Het verschil

De aanmelder is degene die de melding doet. De betrokkene is degene die het probleem heeft of voor wie iets nodig is. Dat kan dezelfde persoon zijn, maar vaak niet: een collega meldt voor een zieke medewerker, een manager voor een nieuwe medewerker, een assistent voor een directeur.

| Situatie | Aanmelder | Betrokkene |
| --- | --- | --- |
| Gebruiker meldt eigen storing | Gebruiker | Gebruiker |
| Collega meldt storing voor ander | Collega | Andere collega |
| Manager vraagt toegang voor nieuwe medewerker | Manager | Nieuwe medewerker |
| Assistent regelt iets voor directie | Assistent | Directielid |

## Waarom het telt

- Het systeem zoekt de juiste apparatuur en rechten bij de betrokkene.
- De terugkoppeling moet bij de juiste persoon terechtkomen.
- Bij autorisatie telt wie de aanvraag mag doen.
- Persoonlijke gegevens horen niet naar een aanmelder die geen recht heeft.

## Stappenplan

1. Vraag aan het begin: voor wie is deze melding?
2. Leg de aanmelder vast met naam en telefoonnummer.
3. Zoek de betrokkene op en koppel die aan het ticket.
4. Vraag wie de terugkoppeling krijgt en leg dat vast.
5. Controleer bij verzoeken over rechten of de aanmelder bevoegd is, bijvoorbeeld als leidinggevende of via een vaste machtiging.
6. Zet de beschrijving in de derde persoon, zodat later duidelijk is wie wat zei.

```text
Aanmelder: <naam, telefoon>
Betrokkene: <naam, afdeling>
Terugkoppeling aan: aanmelder / betrokkene
Autorisatie nodig: ja / nee, gecontroleerd door <naam>
```

## Controle achteraf

- Aanmelder en betrokkene staan beide correct in het ticket.
- De terugkoppeling is gegaan naar de afgesproken persoon.
- Bij een verzoek om rechten is de bevoegdheid van de aanmelder gecontroleerd.
- De beschrijving laat zien wie wat heeft gezegd of gedaan.
