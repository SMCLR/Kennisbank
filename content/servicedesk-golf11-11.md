---
id: sd-meldingen-splitsen-meerdere-vragen
title: Meerdere vragen in één melding splitsen in aparte tickets
category: servicedesk
subcategory: Ticketregistratie
description: Wanneer en hoe je een melding met losse vragen opsplitst voor betere opvolging en rapportage.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [ITSM, TOPdesk, Servicedesk]
tags: [ticket splitsen, registratie, meerdere vragen, opvolging, rapportage, intake]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers stellen in één mail of telefoongesprek vaak meerdere dingen tegelijk: een printerstoring, een toegangsverzoek en een vraag over Teams. Als alles in één ticket blijft staan, kan het ticket pas dicht als het laatste onderdeel klaar is. Ook klopt de rapportage niet meer, want het ticket krijgt één categorie en één prioriteit. Dit artikel laat zien wanneer je splitst en hoe je dat netjes doet.

## Wanneer splits je wel en niet

| Situatie | Splitsen? | Reden |
| --- | --- | --- |
| Storing en nieuw verzoek in één mail | Ja | Verschillende procedures en doorlooptijden |
| Twee onderwerpen voor verschillende teams | Ja | Elk team werkt in een eigen wachtrij |
| Meerdere symptomen van dezelfde oorzaak | Nee | Het blijft één incident |
| Stappen van één verzoek (account en mailbox voor een nieuwe collega) | Nee | Eén verzoek met deeltaken |

## Stappenplan

1. Lees de melding helemaal en markeer elke losse vraag.
2. Bepaal per vraag: is het een incident, een verzoek of een informatievraag?
3. Registreer de eerste vraag in het oorspronkelijke ticket en pas de korte omschrijving aan, zodat die alleen dat onderwerp beschrijft.
4. Maak voor elke andere vraag een nieuw ticket. Gebruik bij voorkeur de splitsfunctie van je ticketsysteem, zodat de koppeling met het hoofdticket blijft bestaan.
5. Geef elk ticket een eigen categorie, prioriteit en behandelaar of team.
6. Meld de gebruiker welke ticketnummers er zijn en waarom.

```text safe
Beste mevrouw Jansen,

Uw melding bevatte twee onderwerpen. Ik heb ze apart vastgelegd:
- M2612-0521: de printer op de eerste verdieping print niet
- V2612-0098: toegang tot de map Inkoop

Beide tickets worden los van elkaar opgevolgd. U ontvangt per ticket bericht.
```

## Veelvoorkomende fouten

- Splitsen zonder de gebruiker te informeren, waardoor die niet begrijpt waarom er meerdere mails komen.
- Een ticket splitsen terwijl het om één oorzaak gaat, met dubbel werk als gevolg.
- De oorspronkelijke korte omschrijving laten staan, waardoor het hoofdticket nog steeds over alles lijkt te gaan.

## Controle achteraf

- Elk ticket heeft één onderwerp, één categorie en één verantwoordelijke.
- De gebruiker heeft alle ticketnummers ontvangen.
- Het hoofdticket verwijst naar de nieuwe tickets, of omgekeerd.

---
id: sd-uitbestede-servicedesk-samenwerking
title: Samenwerken met een uitbestede servicedesk of externe eerstelijnspartij
category: servicedesk
subcategory: Servicedeskorganisatie
description: Afspraken, overdrachtsmomenten en kennisdeling als de eerste lijn door een externe partij wordt gedaan.
kind: concept
platform: ITSM
difficulty: gemiddeld
tech: [ITSM, SLA, Servicedesk]
tags: [uitbesteding, eerste lijn, SLA, overdracht, kennisdeling, escalatie, leverancier]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties laten de eerste lijn door een externe partij doen, vaak buiten kantooruren of voor het hele bedrijf. De samenwerking werkt alleen als beide kanten dezelfde afspraken hebben over wie wat doet en wanneer een melding wordt overgedragen. Dit artikel beschrijft waar je op let als je aan de interne of de externe kant zit.

## Afspraken die je vastlegt

| Onderwerp | Wat leg je vast |
| --- | --- |
| Bereikbaarheid | Openingstijden, telefoonnummer, mailadres, portaal |
| Reactie en oplostijd | Doelen per prioriteit, gemeten in het ticketsysteem |
| Wat de externe partij zelf doet | Wachtwoordreset, standaardverzoeken, eerste diagnose |
| Wat ze overdragen | Alles buiten de kennisbank, storingen met meerdere gebruikers |
| Escalatie | Contactpersoon en telefoonnummer voor prioriteit 1 |
| Toegang | Welke systemen de externe partij mag inzien, met welk account |

## Stappenplan

1. Leg de afspraken vast in een servicedocument en laat beide partijen dat accepteren.
2. Geef de externe partij toegang tot dezelfde kennisbank als je eigen medewerkers, of een geselecteerd deel daarvan.
3. Spreek een vast overdrachtsformat af: gebruiker, symptoom, al uitgevoerde stappen, gevraagde actie.
4. Plan een vast overleg, bijvoorbeeld maandelijks, over aantallen, terugkerende meldingen en klachten.
5. Laat de externe partij nieuwe oplossingen terugmelden, zodat de kennisbank bijgewerkt wordt.

```text safe
OVERDRACHT NAAR INTERNE TWEEDE LIJN
Gebruiker      : A. de Wit, locatie Utrecht
Symptoom       : Geen VPN-verbinding sinds vanochtend
Reeds gedaan   : Herstart laptop, wachtwoord gecontroleerd, VPN-client herstart
Gevraagde actie: Controle VPN-account en logboek
Prioriteit     : 2
```

## Veelvoorkomende fouten

- Tickets doorsturen met alleen de tekst "werkt niet", zodat de tweede lijn opnieuw alles moet vragen.
- Geen afspraak over wijzigingen: de externe partij hoort pas van een storing als gebruikers bellen.
- Kennis alleen bij de externe partij laten staan.

## Controle achteraf

- Het overdrachtsformat wordt in elk doorgestuurd ticket gebruikt.
- De rapportage per maand laat zien welke meldingen terugkeren.
- Wijzigingen en storingen worden vooraf aan de externe partij gemeld.

---
id: sd-herinstalleren-of-verder-zoeken-timebox
title: Herinstalleren of verder zoeken: de timebox-afweging bij hardnekkige werkplekproblemen
category: servicedesk
subcategory: Probleemoplossing
description: Helpt bepalen wanneer een herinstallatie sneller en veiliger is dan doorzoeken naar de oorzaak.
kind: concept
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Servicedesk, Probleemoplossing]
tags: [timebox, herinstallatie, reset, oorzaakanalyse, werkplek, afweging]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms zoek je een uur naar de oorzaak van een probleem dat na een herinstallatie van de app of van Windows in tien minuten weg zou zijn. Soms is herinstalleren juist een fout, omdat de oorzaak terugkomt of omdat je gegevens verliest. Een timebox, een vooraf afgesproken tijdslimiet, helpt je een bewuste keuze te maken.

## De afweging

| Vraag | Antwoord wijst naar |
| --- | --- |
| Treedt het probleem bij meer gebruikers op? | Verder zoeken: herinstalleren lost de oorzaak niet op |
| Staan er lokale gegevens die niet gesynchroniseerd zijn? | Eerst veiligstellen, dan pas beslissen |
| Is de oorzaak na de timebox nog onbekend en is het probleem alleen lokaal? | Herinstalleren of opnieuw uitrollen |
| Kan het binnen een uur weer fout gaan na herstel? | Verder zoeken |

## Stappenplan

1. Spreek aan het begin een timebox af, bijvoorbeeld 30 minuten voor een app en 60 minuten voor een volledige werkplek. Noteer de starttijd in het ticket.
2. Werk in die tijd de standaardchecks af: herstart, andere gebruiker, nieuwe profielmap, logboeken, recente wijzigingen.
3. Noteer wat je hebt uitgesloten. Dat is ook bij herinstallatie nuttig.
4. Is de timebox om, bepaal dan op basis van de tabel: doorzoeken of herstellen.
5. Zet vóór een herinstallatie de gegevens van de gebruiker veilig.

```powershell caution
# Controleer eerst wat er in de gebruikersmap staat en hoe groot dat is
Get-ChildItem C:\Users\<gebruiker> -Directory |
  ForEach-Object { "{0}: {1} MB" -f $_.Name, [math]::Round((Get-ChildItem $_.FullName -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum / 1MB) }
```

6. Laat na herinstallatie de gebruiker zelf testen met de handeling die eerst fout ging.

## Veelvoorkomende fouten

- Herinstalleren zonder te noteren wat de oorzaak was, waardoor de volgende collega hetzelfde probleem krijgt.
- Gegevens niet veiligstellen omdat de gebruiker zegt dat alles in OneDrive staat, zonder dat te controleren.
- Een app herinstalleren terwijl een beheerbeleid de oorzaak is: het probleem komt dan direct terug.

## Controle achteraf

- Het probleem is niet teruggekomen na de eerste herstart en het eerste gebruik.
- Het ticket bevat de uitgesloten oorzaken en de reden voor herinstallatie.
- Terugkerende gevallen zijn gemeld aan de tweede lijn.

---
id: sd-probleem-reproduceren-testaccount
title: Een probleem reproduceren met de gebruiker en een testaccount
category: servicedesk
subcategory: Probleemoplossing
description: Laat zien hoe je vaststelt of een fout aan gebruiker, apparaat of applicatie ligt.
kind: procedure
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Microsoft 365, Servicedesk]
tags: [reproduceren, testaccount, isoleren, apparaat, gebruikersprofiel, diagnose]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een melding als "Excel werkt niet" zegt nog niet waar de fout zit. Door het probleem met dezelfde stappen te herhalen op verschillende combinaties van gebruiker en apparaat, zie je snel of de oorzaak bij het account, het apparaat of de applicatie ligt.

## De vier combinaties

| Gebruiker | Apparaat | Fout? | Conclusie |
| --- | --- | --- | --- |
| Melder | Eigen laptop | Ja | Uitgangspunt |
| Melder | Ander apparaat | Ja | Account of gegevens van de gebruiker |
| Melder | Ander apparaat | Nee | Apparaat of lokaal profiel |
| Testaccount | Apparaat van melder | Ja | Apparaat of installatie |
| Testaccount | Apparaat van melder | Nee | Account, rechten of gebruikersprofiel |

## Stappenplan

1. Laat de gebruiker de fout zelf laten zien, liefst met scherm delen. Noteer elke stap en de exacte foutmelding.
2. Vraag of de fout altijd optreedt of alleen soms, en of hij ook bij andere bestanden of pagina's voorkomt.
3. Probeer dezelfde stappen met een testaccount met dezelfde licenties en groepslidmaatschappen als de gebruiker. Gebruik geen account van een collega zonder diens toestemming.
4. Probeer de stappen op een tweede apparaat, of via de webversie van de dienst.
5. Leg de uitkomst vast met de tabel hierboven.

```text safe
Reproductie, melding M2612-0733
Stap 1 : Excel openen, bestand Begroting.xlsx vanaf SharePoint
Stap 2 : Foutmelding bij openen, 3 van 3 keer
Test A : Testaccount op laptop gebruiker, zelfde fout
Test B : Gebruiker op reservelaptop, geen fout
Conclusie: probleem zit op de laptop, niet in het account
```

## Veelvoorkomende fouten

- Een testaccount gebruiken met andere rechten of licenties, waardoor de vergelijking niet klopt.
- Meerdere dingen tegelijk veranderen, zodat je niet weet wat het verschil maakte.
- Een testaccount met productiegegevens achterlaten zonder het te verwijderen of uit te schakelen.

## Controle achteraf

- Je kunt in één zin zeggen waar de fout zit: account, apparaat of applicatie.
- Het testaccount is uitgelogd en indien nodig opgeruimd.
- De gebruiker is geïnformeerd over de bevinding en de vervolgstap.

---
id: sd-troubleshooting-hypothese-halveringsmethode
title: Systematisch probleemoplossen: hypothese, uitsluiten en halveringsmethode
category: servicedesk
subcategory: Probleemoplossing
description: Een algemene denkmethode om storingen gestructureerd te onderzoeken in plaats van te gokken.
kind: concept
platform: Algemeen
difficulty: beginner
tech: [Servicedesk, Netwerken, Windows]
tags: [troubleshooting, hypothese, halveringsmethode, uitsluiten, diagnose, methode]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie bij een storing steeds iets nieuws probeert, weet achteraf niet wat geholpen heeft. Een vaste methode maakt je sneller en laat je werk overdraagbaar zijn. Dit artikel beschrijft drie technieken die bij bijna elk probleem werken.

## De drie technieken

| Techniek | Wat je doet | Voorbeeld |
| --- | --- | --- |
| Hypothese | Bedenk één mogelijke oorzaak en een test die haar kan weerleggen | Als het DNS is, werkt het IP-adres wel |
| Uitsluiten | Schrap oorzaken die de test heeft weerlegd | Andere gebruiker heeft ook last, dus niet het profiel |
| Halveren | Splits het systeem in twee helften en test welke helft de fout bevat | Laptop, wifi, router, internet: test eerst in het midden |

## Stappenplan

1. Beschrijf het probleem in één zin: wat werkt niet, voor wie, sinds wanneer.
2. Vraag wat er veranderd is: update, nieuwe app, verhuizing, wachtwoordwijziging.
3. Formuleer een hypothese en bepaal welke test haar kan weerleggen.
4. Verander per keer één ding en noteer het resultaat.
5. Bij een lange keten pas je halveren toe. Bij een verbindingsprobleem tussen laptop en website test je bijvoorbeeld eerst de gateway:

```bash
ping -c 4 192.168.1.1
ping -c 4 8.8.8.8
ping -c 4 example.com
```

Werkt de eerste regel niet, zoek dan lokaal. Werkt alleen de laatste niet, dan wijst dat op naamresolutie.

6. Noteer elke uitgesloten oorzaak in het ticket.

## Veelvoorkomende fouten

- Meerdere wijzigingen tegelijk doorvoeren, waardoor het effect onduidelijk blijft.
- Vasthouden aan de eerste hypothese terwijl de test haar al heeft weerlegd.
- De test niet herhalen: een enkele goede ping bewijst weinig bij een wisselend probleem.

## Controle achteraf

- Je kunt aangeven welke oorzaak is vastgesteld en welke zijn uitgesloten.
- De oplossing is getest door de gebruiker.
- Een herhaalbare oplossing staat in de kennisbank.

---
id: sd-gebruikers-informeren-gepland-onderhoud
title: Gebruikers vooraf informeren over gepland onderhoud of een wijziging
category: servicedesk
subcategory: Communicatie
description: Hoe je een heldere aankondiging schrijft met moment, impact en wat de gebruiker moet doen.
kind: template
platform: Algemeen
difficulty: beginner
tech: [Servicedesk, ITSM, Communicatie]
tags: [onderhoud, aankondiging, wijziging, communicatie, impact, gebruikers]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goede aankondiging voorkomt dat gebruikers tijdens onderhoud bellen met de vraag waarom iets niet werkt. De gebruiker wil weten wat er gebeurt, wanneer, wat hij merkt en of hij iets moet doen. Dit artikel geeft de opbouw en een sjabloon.

## Wat erin moet

| Onderdeel | Voorbeeld |
| --- | --- |
| Onderwerp | Wat en voor wie, in de onderwerpregel |
| Moment | Datum, begin- en eindtijd |
| Impact | Wat werkt niet, wat werkt wel |
| Actie | Wat de gebruiker vooraf of achteraf moet doen |
| Contact | Waar hij terecht kan bij vragen |

## Stappenplan

1. Haal de gegevens uit de wijzigingsaanvraag: tijden, betrokken systemen, risico en terugvalplan.
2. Bepaal wie het raakt: alle medewerkers, één locatie of één afdeling.
3. Schrijf in gewone taal. Gebruik geen servernamen als gebruikers die niet kennen.
4. Verstuur de aankondiging ruim vooraf, bijvoorbeeld een week, en herinner kort de dag zelf.
5. Meld na afloop dat het klaar is, ook als alles volgens plan ging.

```text safe
Onderwerp: Zaterdag 12 december 08.00 - 12.00: e-mail en agenda tijdelijk niet bereikbaar

Beste collega's,

Zaterdag 12 december voeren we onderhoud uit aan het mailsysteem.
Van 08.00 tot 12.00 uur kunt u geen e-mail versturen of ontvangen en
is de agenda niet beschikbaar. Mail die in die tijd wordt verstuurd, komt
na afloop aan.

U hoeft niets te doen. Werkt na 12.00 uur iets niet, meld dit dan bij de
servicedesk via het portaal of telefoonnummer 1234.

Met vriendelijke groet,
Servicedesk
```

## Veelvoorkomende fouten

- Een vage eindtijd zoals "in de loop van de dag".
- Wel melden wat er stopt, niet wat gebruikers moeten doen, bijvoorbeeld opslaan en afmelden.
- Geen bericht na afloop, waardoor gebruikers blijven twijfelen.

## Controle achteraf

- De servicedesk kent de tijden en het script voor binnenkomende vragen.
- Er is een melding verstuurd bij start en bij einde.
- Uitloop is direct gemeld met een nieuwe eindtijd.

---
id: sd-stroomstoring-kantoorlocatie-acties
title: Stroom- of netwerkuitval op een kantoorlocatie: eerste acties van de servicedesk
category: servicedesk
subcategory: Storingen
description: Welke informatie je verzamelt, wie je inschakelt en hoe je gebruikers op de locatie informeert.
kind: procedure
platform: Algemeen
difficulty: gemiddeld
tech: [Servicedesk, Netwerken, ITSM]
tags: [stroomstoring, netwerkuitval, locatie, grootstoring, escalatie, communicatie]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als een hele locatie plotseling geen netwerk of stroom meer heeft, bellen veel mensen tegelijk. De servicedesk moet snel vaststellen wat er speelt, de juiste partij inschakelen en voorkomen dat er tientallen losse tickets ontstaan.

## Eerste vragen

| Vraag | Waarom |
| --- | --- |
| Is er ook geen licht of zijn er geen apparaten aan? | Stroom of alleen netwerk |
| Werkt wifi of alleen de bedrade aansluiting niet? | Beperkt de oorzaak tot switch of accesspoint |
| Zijn er meerdere verdiepingen of een deel van het gebouw geraakt? | Omvang |
| Werken mobiele telefoons op 4G of 5G wel? | Onderscheid tussen locatie en dienst |

## Stappenplan

1. Registreer één hoofdticket voor de locatie en koppel alle volgende meldingen daaraan.
2. Vraag een gebruiker ter plaatse om de status van de netwerkapparatuur in de serverruimte of patchkast: lampjes aan of uit, geen eigen reparaties.
3. Is er ook geen stroom, schakel dan facilitair beheer of de verhuurder in. Bij een netwerkstoring schakel je de netwerkbeheerder of provider in met het adres, het circuitnummer en het tijdstip van de eerste melding.
4. Controleer vanaf je eigen plek of de locatie nog bereikbaar is:

```bash
ping -c 4 <publiek-ip-van-de-locatie>
```

Een antwoord wijst erop dat de verbinding nog leeft en het probleem binnen de locatie ligt.

5. Informeer gebruikers via een kanaal dat zonder het getroffen netwerk werkt, zoals sms, mobiele mail of een telefooncirkel.
6. Meld een verwachte hersteltijd alleen als de leverancier die geeft.

## Veelvoorkomende fouten

- Elke melding apart afhandelen in plaats van onder één hoofdticket.
- Gebruikers via e-mail informeren terwijl hun netwerk uit is.
- Na herstel niet controleren of alle apparaten, zoals printers en telefoons, weer opgestart zijn.

## Controle achteraf

- Alle gekoppelde tickets zijn gesloten met een verwijzing naar het hoofdticket.
- Gebruikers hebben een melding ontvangen dat de storing voorbij is.
- Tijden en oorzaak zijn vastgelegd voor evaluatie met de leverancier.

---
id: sd-avg-verzoek-betrokkene-doorzetten
title: AVG-verzoek van een betrokkene dat bij de servicedesk binnenkomt correct doorzetten
category: servicedesk
subcategory: Privacy en ethiek
description: Herkennen van inzage- en verwijderverzoeken en deze tijdig bij de privacyfunctionaris neerleggen.
kind: procedure
platform: Algemeen
difficulty: gemiddeld
tech: [AVG, Servicedesk, Privacy]
tags: [AVG, inzageverzoek, verwijderverzoek, betrokkene, privacy, functionaris gegevensbescherming]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een medewerker, klant of ander persoon kan op grond van de AVG vragen welke gegevens een organisatie van hem heeft, om correctie of om verwijdering. Zo'n verzoek komt soms bij de servicedesk binnen, bijvoorbeeld als gewone mail of telefoontje. De servicedesk handelt het niet inhoudelijk af, maar zet het snel en correct door, omdat een wettelijke termijn loopt.

## Herkennen

| Signaal in de melding | Mogelijk verzoek |
| --- | --- |
| Welke gegevens hebben jullie van mij? | Inzage |
| Verwijder mijn gegevens of mijn account | Verwijdering |
| Mijn adres of naam is onjuist in jullie systeem | Correctie |
| Stop met het gebruik van mijn gegevens voor reclame | Bezwaar |

## Stappenplan

1. Herken het verzoek, ook als de woorden AVG of privacy niet voorkomen.
2. Voer zelf niets uit: geen gegevens opzoeken, geen account verwijderen, geen gegevens versturen.
3. Leg het verzoek vast in een apart ticket met de categorie privacy en de datum en tijd van ontvangst. Die datum bepaalt het begin van de termijn, die de wet op één maand stelt.
4. Zet het ticket direct door naar de privacyfunctionaris, de functionaris gegevensbescherming of de afdeling die de procedure beheert.
5. Bevestig de ontvangst aan de aanvrager met een neutrale tekst en zonder inhoudelijke toezeggingen.

```text safe
Beste heer Bakker,

Wij hebben uw verzoek ontvangen en doorgezet naar onze privacyfunctionaris.
Die neemt contact met u op over de afhandeling en eventueel over het
vaststellen van uw identiteit.

Uw referentienummer is P2612-0014.

Met vriendelijke groet,
Servicedesk
```

## Veelvoorkomende fouten

- Een verwijderverzoek zelf uitvoeren, waardoor bewaarplichten of lopende zaken worden geschonden.
- Gegevens per mail opsturen zonder dat de identiteit is vastgesteld.
- Het verzoek in de gewone wachtrij laten liggen en de termijn missen.

## Controle achteraf

- Het ticket staat bij de privacyfunctionaris, met de ontvangstdatum.
- De aanvrager heeft een bevestiging en een referentienummer.
- Er zijn geen persoonsgegevens verstuurd of gewijzigd door de servicedesk.

---
id: sd-vermoeden-misbruik-it-middelen
title: Melding over mogelijk misbruik van IT-middelen door een medewerker vertrouwelijk afhandelen
category: servicedesk
subcategory: Privacy en ethiek
description: Welke stappen je wel en niet zet en naar wie je zo'n gevoelige melding doorzet.
kind: procedure
platform: Algemeen
difficulty: gemiddeld
tech: [Servicedesk, Security, Privacy]
tags: [misbruik, vertrouwelijkheid, melding, escalatie, integriteit, onderzoek]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms meldt een collega of leidinggevende dat een medewerker zijn laptop of account vermoedelijk misbruikt, bijvoorbeeld voor verboden content of het kopiëren van bedrijfsgegevens. De servicedesk is hierbij geen opsporingsinstantie. Je taak is de melding vastleggen, geheimhouden en doorzetten naar de juiste functie.

## Wat doe je wel en niet

| Wel | Niet |
| --- | --- |
| Feiten van de melder noteren | Zelf de mailbox, bestanden of logboeken van de medewerker doorzoeken |
| Ticket met beperkte zichtbaarheid aanmaken | De melding in een gewone wachtrij of teamchat bespreken |
| Doorzetten naar security, HR of de leidinggevende volgens het beleid | De betrokken medewerker zelf aanspreken of waarschuwen |
| Bewijs niet verwijderen of wijzigen | Het apparaat opnieuw installeren of het account verwijderen |

## Stappenplan

1. Luister en noteer wie meldt, wat is waargenomen, wanneer en waar. Schrijf geen conclusies op.
2. Maak een vertrouwelijk ticket aan, dat alleen zichtbaar is voor een beperkte groep.
3. Zet de melding door naar de aangewezen functie. Wie dat is, staat in het beveiligings- of integriteitsbeleid van de organisatie.
4. Voer alleen acties uit op uitdrukkelijk verzoek van die functie, zoals het blokkeren van een account.
5. Bevestig aan de melder dat de melding is doorgegeven, zonder details over het vervolg.

```text safe
Vertrouwelijk ticket
Melder      : afdelingsmanager Logistiek
Waargenomen : melder zag op 8 december dat een collega grote hoeveelheden
              bestanden naar een privé-opslag kopieerde
Gedaan      : melding vastgelegd, doorgezet naar security officer
Vervolg     : bij security; servicedesk voert alleen opdrachten uit
```

## Veelvoorkomende fouten

- Er onderling over praten op de werkvloer, waardoor een onschuldige medewerker beschadigd kan raken.
- Op eigen initiatief logboeken bekijken terwijl daar geen opdracht voor is.
- Een apparaat opnieuw installeren voor het onderzoek is afgerond, waardoor bewijs verdwijnt.

## Controle achteraf

- Het ticket is alleen toegankelijk voor de aangewezen personen.
- De doorzetting en het tijdstip zijn vastgelegd.
- Er zijn geen eigen onderzoeksacties uitgevoerd zonder opdracht.

---
id: sd-vertrouwelijkheid-meekijken-scherm
title: Vertrouwelijk omgaan met wat je ziet bij meekijken op een scherm of in een mailbox
category: servicedesk
subcategory: Privacy en ethiek
description: Beroepshouding en afspraken over toestemming en geheimhouding bij ondersteuning op afstand.
kind: concept
platform: Algemeen
difficulty: beginner
tech: [Servicedesk, Privacy, Ondersteuning op afstand]
tags: [vertrouwelijkheid, meekijken, toestemming, geheimhouding, beroepshouding, remote support]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: ITIL-servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij ondersteuning op afstand of bij een bureau zie je soms meer dan nodig is: persoonlijke mail, een salarisoverzicht, een bericht van een leidinggevende. Gebruikers moeten erop kunnen vertrouwen dat je dit niet doorvertelt of onnodig opent. Dit artikel beschrijft de houding en de afspraken die daarbij horen.

## Afspraken

| Situatie | Houding |
| --- | --- |
| Gebruiker vraagt hulp | Vraag toestemming vóór je meekijkt of het scherm overneemt |
| Je ziet gevoelige informatie | Kijk weg, scroll door en meld het niet door aan anderen |
| Je hebt toegang tot een mailbox nodig | Doe dat alleen met toestemming van de gebruiker of op formele opdracht |
| Je moet een bestand openen om de fout te zien | Vraag eerst of de gebruiker een testbestand of geanonimiseerd voorbeeld heeft |
| Een collega vraagt wat je gezien hebt | Antwoord dat je dat niet bespreekt |

## Stappenplan

1. Vraag aan het begin van de sessie: "Mag ik meekijken op uw scherm?" en leg uit waarom.
2. Beperk je tot het scherm of de app die voor de fout nodig is. Sluit andere vensters of vraag de gebruiker dat te doen.
3. Open nooit mappen of berichten die niets met de melding te maken hebben.
4. Vertel de gebruiker wanneer je het scherm loslaat, en sluit de verbinding.
5. Noteer in het ticket wat je hebt gedaan, zonder inhoud van wat je zag.

```text safe
Ticket M2612-0801
Actie    : Op afstand meegekeken met toestemming van gebruiker
Handeling: Outlook-profiel opnieuw aangemaakt
Opmerking: Geen inhoud van berichten bekeken of vastgelegd
```

## Veelvoorkomende fouten

- Zonder te vragen een schermdeelsessie starten of overnemen.
- In het ticket schrijven wat er in een mail of document stond.
- Op de gang of in de teamchat vertellen wat je bij een gebruiker hebt gezien.

## Controle achteraf

- De sessie is gestopt en de gebruiker weet dat.
- Het ticket bevat geen persoonlijke inhoud.
- Je hebt niets doorgegeven van wat je toevallig zag.
