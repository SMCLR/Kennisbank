---
id: servicedesk-de-escaleren-gefrustreerde-beller-gesprekstechniek
title: De-escaleren van een gefrustreerde beller met gesprekstechnieken
category: servicedesk
subcategory: Communicatie en gespreksvoering
description: Praktische gesprekstechniek om emotionele of boze bellers op de servicedesk rustig te krijgen en weer terug te brengen naar de inhoud.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, Telefonie, Servicedesk, Communicatie]
tags: [de-escaleren, gefrustreerde beller, boze klant, gesprekstechniek, LSD-methode, empathie, servicedesk, communicatie, telefonische ondersteuning, escalatie voorkomen, customer service, call handling]
wp: [B1-K2-W1, B1-K3-W1]
related: [servicedesk-verwachtingsmanagement-onbekende-oplostijd, servicedesk-eerste-lijn-triage-vragenlijst-standaard, servicedesk-vip-spoedmelding-afhandeling-afspraken, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: ITIL 4 Service Desk Practice Guide | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze gesprekstechniek wanneer een gebruiker boos, gestrest of ongeduldig belt over een storing of trage afhandeling. Door eerst de emotie op te vangen en daarna gestructureerd feiten te verzamelen, voorkom je discussies en kun je het incident sneller oplossen.

## De vijf fasen van de-escalatie

Een gefrustreerde beller staat pas open voor technische vragen nadat hij zich gehoord voelt. Werk het gesprek daarom altijd in vaste volgorde af en pas daarbij de LSD-methode toe (Luisteren, Samenvatten, Doorvragen).

| Fase | Doel | Voorbeeldzin | Vermijden |
| --- | --- | --- | --- |
| 1. Emotie laten zakken | Ruimte geven zonder te onderbreken | "Ik luister naar u, vertelt u rustig wat er is gebeurd." | "U moet even kalmeren." |
| 2. Erkennen en begrenzen | Begrip tonen zonder schuld te bekennen | "Ik snap dat dit heel vervelend is vlak voor uw presentatie." | "Daar kan ik ook niets aan doen." |
| 3. Samenvatten | Feiten scheiden van emotie | "Als ik u goed begrijp, kunt u sinds 09:00 uur niet bij de gedeelde schijf." | "Ja, ja, dat heb ik al gehoord." |
| 4. Eigenaarschap nemen | Vertrouwen terugwinnen met een actieplan | "Ik pak dit nu direct met u op en leg alles vast onder een nieuw nummer." | "U had eerst een mail moeten sturen." |
| 5. Concreet afspreken | Duidelijk vervolg en tijdstip vastleggen | "Ik bel u uiterlijk om 11:30 uur terug met een update." | "We komen er zo snel mogelijk op terug." |

> [!VERIFIEER] Controleer het interne agressieprotocol van jouw organisatie voor de exacte grens bij schelden of bedreigen. Meestal geldt de regel van eenmaal waarschuwen, gevolgd door het netjes beeindigen van de verbinding en het melden bij de teamleider.

## Gesprekssjabloon en formuleringen

Gebruik onderstaand belscript als houvast tijdens een lastig gesprek. Houd je stemtempo bewust iets lager en blijf rustig ademen.

```text safe
[1. Opening en ruimte geven]
"Goedemorgen, Servicedesk Contoso, met [eigen naam]. Ik hoor dat u flink vastloopt.
Neemt u even de tijd om uit te leggen waar u precies tegenaan loopt."

[2. Erkennen zonder in de verdediging te schieten]
"Dat is inderdaad erg onhandig als u nu een deadline heeft. Bedankt dat u dit direct meldt."

[3. Overgang naar feiten met LSD]
"Om u zo snel mogelijk te helpen, vat ik even samen wat ik heb gehoord:
u krijgt een foutmelding bij het openen van [applicatie/schijf] sinds [tijdstip]. Klopt dat?"

[4. Grens aangeven bij persoonlijk verwijt of schelden]
"Ik wil dit probleem graag voor u oplossen, maar ik vraag u wel om op een respectvolle toon
met mij te praten. Als we rustig doorgaan, kan ik dit nu meteen voor u onderzoeken."

[5. Afsluiting met concrete vervolgstap]
"Ik heb dit geregistreerd onder [ticketnummer]. Ik controleer nu direct [eerste stap] en
neem uiterlijk om [tijdstip] weer contact met u op via [telefoon/e-mail]."
```

## Voorbeeld

Hieronder zie je een uitgewerkte gespreksnotitie in het ticketsysteem na een gede-escaleerd telefoongesprek over een netwerkschijf op `SRV-01`.

```text output
Ticketnummer : INC-2026-0412
Melder       : M. de Vries (Afdeling Verkoop)
Status       : In behandeling (1e lijn)
Context      : Melder belde geirriteerd omdat de offerte-map op \\SRV-01.contoso.local\Verkoop
               (10.20.10.5) onbereikbaar was, 20 minuten voor een klantgesprek.
Gespreksverloop:
- Melder laten uitpraten (ca. 45 sec) en frustratie rondom deadline erkend.
- Samengevat: foutmelding "Netwerkpad niet gevonden" op werkstation WKS-018 sinds 10:15 uur.
- Stemming kalmeerde na toezegging van directe controle en tijdelijke workaround.
Afspraak     : Binnen 15 minuten terugbellen met resultaat of tijdelijke toegang via OneDrive.
```

## Veelvoorkomende fouten

- In de verdediging schieten of de schuld bij een andere afdeling leggen, waardoor de gebruiker zich afgescheept voelt.
- Zeggen dat de beller "rustig moet blijven", wat in de praktijk bijna altijd olie op het vuur gooit.
- Meteen technische vragen afvuren terwijl de beller zijn verhaal nog niet kwijt is.
- Onrealistische beloftes doen ("binnen vijf minuten opgelost") alleen om snel van het gesprek af te zijn.

## Controle achteraf

- Controleer of de ticketomschrijving feitelijk en neutraal is vastgelegd zonder subjectieve oordelen over de beller.
- Verifieer dat de afgesproken terugbeltijd als herinnering in je agenda of ITSM-tool staat.
- Bespreek een zwaar of grensoverschrijdend gesprek kort na met een collega of teamleider om scherp te blijven voor het volgende telefoontje.
---
id: servicedesk-verwachtingsmanagement-onbekende-oplostijd
title: Verwachtingsmanagement bij een onbekende oplostijd
category: servicedesk
subcategory: Communicatie en gespreksvoering
description: Werkwijze om eindgebruikers helder op de hoogte te houden wanneer de definitieve oplostijd van een incident nog onbekend is.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, TOPdesk, E-mail, SLA]
tags: [verwachtingsmanagement, onbekende oplostijd, terugbelafspraak, statusupdate, klantcommunicatie, SLA, doorlooptijd, servicedesk, updatefrequentie, expectation management, incident communication, workaround]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [servicedesk-de-escaleren-gefrustreerde-beller-gesprekstechniek, sla-kpi-afspraken, topdesk-sla-statussen-doorlooptijd-bewaken, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Service Management Kennisbank | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze sjablonen en richtlijnen wanneer een incident is doorgezet naar de tweede lijn, derde lijn of een externe leverancier en nog niet bekend is wanneer de oplossing gereed is. Goed verwachtingsmanagement voorkomt herhaalde telefoontjes en frustratie bij de eindgebruiker.

## Updatefrequenties en communicatieprincipes

Als je de oplostijd niet kent, beloof je geen oplostijd maar wel een **volgend contactmoment**. Ook het bericht dat er nog geen nieuwe uitkomst is, vormt waardevolle communicatie omdat de gebruiker weet dat de melding niet is vergeten.

| Prioriteit | Maximaal update-interval | Voorkeurskanaal | Verplichte onderdelen in update |
| --- | --- | --- | --- |
| P1 (Kritiek) | Elke 30 tot 60 minuten | Telefoon en statusbericht | Huidige status, lopende actie, tijdstip volgende update |
| P2 (Hoog) | Elke 2 tot 4 uur | Telefoon of e-mail | Status bij behandelaar, eventuele workaround, volgend contactmoment |
| P3 (Normaal) | Eens per werkdag | E-mail of portaal | Voortgang, wachtpunt (intern of leverancier), verwachte vervolgstap |
| P4 (Laag) | Eens per 2 tot 3 werkdagen | Portaal of e-mail | Planning in backlog, eerstvolgende controlemoment |

> [!VERIFIEER] Stem de maximale update-intervallen en gebruikte kanalen altijd af op de geldende SLA en OLA van jouw organisatie. Sommige ITSM-omgevingen sturen automatische updates bij een statuswijziging; controleer of je geen dubbele berichten verzendt.

## Sjablonen voor statusupdates

Pas onderstaande basisteksten aan op de situatie en vermijd technisch jargon waar de eindgebruiker niets mee kan.

```text safe
[Sjabloon 1 - Eerste melding bij doorzetting zonder bekende oplostijd]
Onderwerp: Update melding [ticketnummer] - [korte omschrijving]

Beste [naam melder],

Uw melding over [korte omschrijving probleem] is onderzocht door de servicedesk en
overgedragen aan [teamnaam of leverancier] voor diepgaand onderzoek.

Op dit moment is de exacte oplostijd nog niet bekend, omdat eerst de oorzaak op
[systeem/dienst] moet worden vastgesteld.
Tijdelijke oplossing (workaround): [beschrijf workaround, of vermeld dat deze er nog niet is].

U ontvangt uiterlijk op [datum] om [tijdstip] een nieuwe update van mij, ook als het
probleem dan nog in onderzoek is.

Met vriendelijke groet,
[Eigen naam] - Servicedesk

[Sjabloon 2 - Tussentijdse update zonder nieuwe doorbraak]
Onderwerp: Voortgang melding [ticketnummer] - nog in onderzoek

Beste [naam melder],

Zoals afgesproken geef ik u een update over uw melding [ticketnummer].
[Teamnaam/leverancier] is op dit moment bezig met [concrete lopende stap, bijv. loganalyse].
De definitieve oplostijd is helaas nog niet vast te stellen.

Zodra er nieuws is neem ik direct contact op, en anders hoort u uiterlijk op [datum]
om [tijdstip] weer van mij.

Met vriendelijke groet,
[Eigen naam] - Servicedesk
```

## Voorbeeld

Onderstaand voorbeeld laat een verzonden klantupdate zien vanuit het ticketsysteem bij een onbekende storing op een interne applicatieserver.

```text output
Van       : servicedesk@contoso.local
Aan       : j.bakker@contoso.local
Onderwerp : Update melding INC-2026-0419 - Traagheid facturatieportaal
Verzonden : 2026-12-02 11:00

Beste heer Bakker,

Uw melding over het traag laden van het facturatieportaal op SRV-01.contoso.local (10.20.10.5)
is doorgestuurd naar Team Systeembeheer (2e lijn). Zij analyseren momenteel de databasebelasting
en het geheugengebruik van de server.

De definitieve oplostijd kunnen wij op dit moment nog niet aangeven. Als tijdelijke workaround
kunt u facturen bekijken via het exportoverzicht in de rapportagemodule.

Ik geef u vandaag uiterlijk om 15:00 uur opnieuw een statusupdate, ook als het onderzoek nog loopt.

Met vriendelijke groet,
Servicedesk Contoso
```

## Veelvoorkomende fouten

- Een gok doen naar de oplostijd ("het zal voor de lunch wel klaar zijn") terwijl de tweede lijn nog geen inschatting heeft gegeven.
- Niets laten horen omdat er "nog geen nieuws is", waardoor gebruikers opnieuw gaan bellen of klachten indienen.
- De melding op `Wachten op leverancier` zetten zonder een eigen terugbeldatum of opvolgtaak in te plannen.
- Onbegrijpelijke interne logs of afkortingen rechtstreeks doorsturen naar een niet-technische melder.

## Controle achteraf

- Controleer of de statusupdate zichtbaar in de voortgang van het ticket is gelogd met datum en tijdstip.
- Zet een herinnering of streefdatum voor het beloofde vervolgmoment in je ITSM-systeem.
- Verifieer of een eventuele workaround helder genoeg is beschreven zodat de melder er direct mee verder kan.
---
id: servicedesk-vip-spoedmelding-afhandeling-afspraken
title: Afhandeling en afspraken voor VIP- en spoedmeldingen
category: servicedesk
subcategory: Incidentbeheer en prioritering
description: Procedure voor het herkennen, prioriteren, escaleren en terugkoppelen van VIP-meldingen en bedrijfskritische spoedincidenten.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITSM, TOPdesk, SLA, Escalatiebeheer]
tags: [VIP-melding, spoedmelding, prioriteit, impact, urgentie, escalatie, P1-incident, SLA, servicedesk, directieondersteuning, urgent incident, priority matrix]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [sla-kpi-afspraken, itil-incident-probleem-wijziging, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-verwachtingsmanagement-onbekende-oplostijd]
status: practice
errorcodes: []
source: ITIL 4 Incident Management Practice Guide | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om snel onderscheid te maken tussen een VIP-melding en een bedrijfskritische spoedmelding (P1), zodat beide volgens de juiste voorrangsregels en zonder onnodige vertraging worden opgepakt.

## Onderscheid tussen VIP en bedrijfskritische spoed

Een VIP-gebruiker (zoals directie, raad van bestuur of een medewerker op een kritieke locatie) krijgt versnelde aandacht, maar een enkelvoudig VIP-probleem is niet automatisch een organisatiebrede P1-storing. Beoordeel daarom altijd zowel **impact** (hoeveel mensen of processen geraakt zijn) als **urgentie** (hoeveel haast er is).

| Kenmerk | VIP-melding | Bedrijfskritische spoed (P1) | Standaard incident (P3) |
| --- | --- | --- | --- |
| Omvang | Meestal 1 gebruiker met hoge functie | Hele afdeling, vestiging of kernproces | 1 gebruiker of klein team |
| Voorrang | Versnelde oppak binnen eigen prioriteit | Directe stop op regulier werk, crisisoverleg | Afhandeling volgens standaard wachtrij |
| Escalatie | Warme overdracht naar ervaren behandelaar | Directe melding bij Incident Manager en 2e/3e lijn | Reguliere doorzetting via wachtrij |
| Communicatie | Persoonlijk en proactief (vaak telefonisch) | Brede statusmelding plus vaste update-intervallen | Via ticketportaal of e-mail |

> [!VERIFIEER] Controleer de actuele VIP-lijst en de formele prioriteitenmatrix van jouw organisatie. De exacte responstijden (bijvoorbeeld 15 minuten voor VIP en 10 minuten voor P1) en wie een P1 mag afkondigen verschillen per bedrijf.

## Escalatieroute en registratiesjabloon

Volg bij een VIP- of spoedmelding altijd een vaste werkwijze met warme overdracht. Zet een spoedmelding nooit stilzwijgend in een groepswachtrij.

```text safe
[Stappenplan VIP- of spoedmelding]
1. Verifieer direct of de melder een VIP-markering heeft of dat een kernproces stilligt.
2. Registreer het ticket meteen (of laat een collega meeschrijven bij acute P1-telefoon).
3. Stel impact, urgentie en prioriteit in volgens de matrix; voeg label [VIP] of [P1-SPOED] toe.
4. Neem telefonisch of direct via chat contact op met de aangewezen 2e/3e-lijns behandelaar
   (warme overdracht) en geef het ticketnummer door.
5. Informeer de teamleider of Incident Manager zodra de verwachte uitval langer duurt dan
   de afgesproken drempelwaarde.
6. Koppel persoonlijk terug aan de melder en leg elke update met tijdstip vast in het ticket.

[Kort escalatiebericht voor warme overdracht]
URGENTIE    : [P1-SPOED / P2-VIP]
TICKET      : [ticketnummer]
MELDER      : [naam, functie, telefoonnummer]
IMPACT      : [aantal gebruikers / getroffen systeem of presentatie]
SYMPTOMEN   : [exacte foutmelding en starttijd]
AL GETEST   : [reeds uitgevoerde checks]
VERWACHTING : [terugbeltijd die met melder is afgesproken]
```

## Voorbeeld

Hieronder zie je een warme overdracht in het interne incidentkanaal voor een directe VIP-spoedmelding tijdens een bestuursvergadering.

```text output
[ESCALATIE - P2-VIP]
TICKET      : INC-2026-0425
MELDER      : A. van Dijk (Directie - VIP), toestel 4012
IMPACT      : Kan niet aanmelden op bestuurskamer-laptop WKS-DIR-01; vergadering start over 15 min
SYMPTOMEN   : Foutmelding "Er zijn momenteel geen aanmeldservers beschikbaar" bij domein contoso.local
NETWERK     : IP 10.20.10.48 ontvangen via DHCP, ping naar DC SRV-01 (10.20.10.5) geeft time-out
AL GETEST   : Netwerkkabel vervangen en wifi-profiel getest; zelfde resultaat op VLAN 20
ACTIE       : Warme overdracht telefonisch bevestigd met R. Smit (2e lijn Netwerk) om 09:47
VERWACHTING : Melder krijgt uiterlijk om 09:55 terugkoppeling of vervangende laptop
```

## Veelvoorkomende fouten

- Een spoedmelding alleen doorzetten naar een tweede-lijnswachtrij zonder iemand persoonlijk te bellen of aan te spreken.
- Elke melder die "spoed!" roept blindelings P1 geven zonder impact en urgentie te toetsen, waardoor echte storingen ondersneeuwen.
- Vergeten om bij een VIP-melding een geschikte workaround aan te bieden (zoals een leenlaptop of webversie) terwijl de storing wordt onderzocht.
- Beveiligingsregels overslaan voor een VIP, zoals een wachtwoord resetten zonder identiteitsverificatie.

## Controle achteraf

- Controleer of de juiste prioriteit, categorie en eventuele VIP-markering correct in het ticket staan voor SLA-rapportage.
- Bevestig na oplossing persoonlijk bij de VIP of hoofdaanmelder dat alles weer werkt voordat het ticket wordt afgesloten.
- Plan bij een P1-storing een korte evaluatie of probleemticket (Problem Management) in om herhaling te voorkomen.
---
id: servicedesk-eerste-lijn-triage-vragenlijst-standaard
title: Standaard triage-vragenlijst voor de eerstelijns servicedesk
category: servicedesk
subcategory: Intake en triage
description: Gestructureerde vragenlijst waarmee de eerste lijn snel de impact, omvang en technische context van een melding vaststelt.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, TOPdesk, Servicedesk, Active Directory]
tags: [triage, vragenlijst, intake, eerste lijn, 5W-vragen, incidentregistratie, classificatie, probleemisolatie, servicedesk, first line support, troubleshooting intake, ticketkwaliteit]
wp: [B1-K2-W1, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, geen-internet-diagnosepad, aanmelden-domeinverbinding-diagnosepad]
status: practice
errorcodes: []
source: ITIL 4 Service Desk Practice Guide | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze standaard triage-vragenlijst bij iedere nieuwe melding via telefoon, balie of chat. Met een vaste set vragen verzamel je in twee minuten alle gegevens die nodig zijn om een incident direct op te lossen of compleet door te zetten naar de tweede lijn.

## De kernvragen van eerstelijns triage

Door steeds dezelfde bouwstenen uit te vragen voorkom je dat een tweede-lijnsbeheerder het ticket moet terugsturen wegens ontbrekende informatie. Stel alleen vragen die relevant zijn voor het gemelde probleem.

| Onderdeel | Voorbeeldvraag aan de melder | Doel voor diagnose | Verplicht vastleggen |
| --- | --- | --- | --- |
| Wie en waar | Voor wie is de melding en werk je op kantoor of thuis? | Account, netwerkpad en VPN bepalen | Naam, gebruikersnaam, locatie |
| Wat exact | Wat probeer je te doen en welke foutmelding zie je letterlijk? | Symptoom onderscheiden van aanname | Applicatie en exacte fouttekst |
| Welk apparaat | Op welk werkstation of mobiel apparaat treedt dit op? | Koppeling met CMDB en remote beheer | Computernaam of asset-ID |
| Wanneer en wijziging | Sinds wanneer speelt dit en werkte het eerder wel? | Koppeling met updates of wijzigingen | Starttijd en recente wijziging |
| Omvang | Hebben collega's op dezelfde afdeling hetzelfde probleem? | Impact bepalen (individueel vs. breed) | Aantal getroffen gebruikers |
| Urgentie en workaround | Blokkeert dit je werk en kun je tijdelijk uitwijken? | Prioriteit juist classificeren | Impact, urgentie, workaround |

> [!VERIFIEER] Houd rekening met de AVG en het interne beveiligingsbeleid: noteer nooit wachtwoorden, pincodes of gevoelige persoonsgegevens in het ticket. Controleer ook welke CMDB-velden verplicht zijn in jouw ITSM-systeem.

## Standaard intake-sjabloon voor het ticket

Kopieer onderstaand sjabloon in het omschrijvingsveld van een nieuw incident zodat elke behandelaar de kerngegevens direct op dezelfde plek terugvindt.

```text safe
[TRIAGE-INTAKE 1E LIJN]
Melder / Account : [volledige naam / gebruikersnaam]
Bereikbaarheid   : [telefoonnummer / Teams / kantoor- of thuiswerkplek]
Asset / Device   : [computernaam of serienummer, bijv. WKS-042]
Dienst / App     : [applicatie, server of netwerkdienst]
Exacte fouttekst : [letterlijke foutmelding of foutcode]
Starttijd        : [datum en tijdstip waarop het voor het eerst optrad]
Recente wijziging: [Windows-update, wachtwoordwijziging, nieuwe kabel, geen]
Omvang           : [alleen melder / meerdere collega's / hele locatie]
Workaround       : [ja + omschrijving / nee]

[REEDS UITGEVOERDE 1E-LIJNS CONTROLES]
1. [bijv. apparaat herstart / andere browser getest]
2. [bijv. netwerkverbinding en IP-adres gecontroleerd]
3. [bijv. accountstatus in Active Directory gecontroleerd]
```

## Voorbeeld

Hieronder zie je een volledig ingevuld triage-sjabloon voor een gebruiker die geen toegang heeft tot een interne webapplicatie op `SRV-01`.

```text output
[TRIAGE-INTAKE 1E LIJN]
Melder / Account : S. Jansen / sjansen@contoso.local
Bereikbaarheid   : 06-12345678 / Thuiswerkplek (via VPN)
Asset / Device   : WKS-042 (Windows 11 Pro)
Dienst / App     : Intern urenportaal (https://uren.contoso.local)
Exacte fouttekst : "ERR_NAME_NOT_RESOLVED" in Microsoft Edge
Starttijd        : 2026-12-02 rond 08:45 (gisteren werkte het nog probleemloos)
Recente wijziging: VPN-client vanochtend automatisch bijgewerkt
Omvang           : Melder + 2 thuiswerkende collega's uit team Finance
Workaround       : Nee, urenregistratie sluit vandaag om 17:00 uur

[REEDS UITGEVOERDE 1E-LIJNS CONTROLES]
1. Externe websites (bijv. overheid.nl) laden wel; internetverbinding is actief.
2. ipconfig /all toont VPN-adapter zonder interne DNS-server 10.20.10.5 (SRV-01).
3. nslookup uren.contoso.local faalt met time-out; ticket doorgezet naar 2e lijn Netwerk.
```

## Veelvoorkomende fouten

- Alleen noteren "internet doet het niet" of "Outlook stuk" zonder foutmelding, starttijd of asset-ID.
- De conclusie van de gebruiker klakkeloos overnemen ("de server ligt eruit") zonder naar het feitelijke symptoom te vragen.
- Vergeten te vragen of het probleem ook bij collega's speelt, waardoor een bredere storing te laat wordt herkend.
- Doorvragen op irrelevante details terwijl de foutmelding al direct naar een bekend kennisartikel verwijst.

## Controle achteraf

- Lees het ingevulde ticket kort na en stel jezelf de vraag of een collega zonder extra telefoontje direct verder kan.
- Koppel het juiste asset (object uit de CMDB) en een passende categorie zodat rapportages kloppen.
- Controleer of er al een lopende mastermelding of bekende storing (Major Incident) openstaat met dezelfde symptomen.
---
id: servicedesk-dienstoverdracht-dagstart-wachtdienst-checklist
title: Checklist voor dienstoverdracht, dagstart en wachtdienst
category: servicedesk
subcategory: Procesvoering en samenwerking
description: Vaste checklist voor de dagstart, ploegwissel en overdracht naar of vanuit de wachtdienst zodat geen enkel openstaand incident blijft liggen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITSM, TOPdesk, Monitoring, Servicedesk]
tags: [dienstoverdracht, dagstart, wachtdienst, stand-up, checklist, shift handover, consignatiedienst, openstaande tickets, escalatieoverdracht, servicedesk, on-call handover, continuiteit]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W1]
related: [topdesk-sla-statussen-doorlooptijd-bewaken, oplossing-documenteren-escaleren, servicedesk-vip-spoedmelding-afhandeling-afspraken, kennisartikel-schrijven-kb]
status: practice
errorcodes: []
source: ITIL 4 Service Desk Practice Guide | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze checklist bij de dagstart, bij een dienst- of ploegwissel en bij het overdragen naar of overnemen van de wachtdienst (consignatiedienst). Zo borg je dat lopende storingen, SLA-deadlines en geplande wijzigingen helder bij de volgende behandelaar terechtkomen.

## Overdrachtsmomenten en verantwoordelijkheden

Een goede overdracht duurt kort, is schriftelijk vastgelegd en wordt waar mogelijk mondeling bevestigd. Ieder overdrachtsmoment heeft een eigen zwaartepunt.

| Moment | Deelnemers | Richtduur | Kernfocus |
| --- | --- | --- | --- |
| Dagstart (ochtend) | Volledig servicedeskteam en teamleider | 10 tot 15 min | Nacht- en wachtdienstmeldingen, SLA-risico's, geplande changes van vandaag |
| Ploegwissel (dag) | Vertrekkende en opkomende dienst | 5 tot 10 min | Open P1/P2-tickets, lopende terugbelafspraken, drukte op wachtrijen |
| Overdracht naar wachtdienst | Laatste dagdienst en dienstdoende beheerder | 5 tot 10 min | Actieve monitoringalerts, lopende onderhoudsvensters, escalatiecontacten |
| Terugdracht uit wachtdienst | Wachtdienstbeheerder en vroege dagdienst | 5 tot 10 min | Uitgevoerde noodingrepen, nog openstaande vervolgacties, nieuwe incidenten |

> [!VERIFIEER] Stem de overdrachtstijden, escalatienummers en regels voor het activeren van de wachtdienst altijd af op het rooster en de interne calamiteitenprocedure van jouw organisatie.

## Overdrachtssjabloon voor logboek en wachtdienst

Vul onderstaande checklist in het gezamenlijke overdrachtslogboek in voordat je uitlogt. Laat lege onderdelen bewust op `Geen` staan zodat duidelijk is dat ze zijn gecontroleerd.

```text safe
[DIENSTOVERDRACHT CHECKLIST]
Datum / Tijd     : [JJJJ-MM-DD HH:MM]
Overgedragen door: [naam vertrekkende medewerker]
Overgenomen door : [naam opkomende medewerker / wachtdienst]

1. KRITIEKE INCIDENTEN (P1 / P2 / VIP)
- [Ticketnummer] | [korte status] | [afgesproken volgende updatetijd]

2. SLA-RISICO'S EN TERUGBELAFSPRAKEN
- [Ticketnummer] | [streefdatum/tijd] | [actie voor opkomende dienst]

3. MONITORING EN BACK-UPSTATUS
- Kritieke alerts : [Geen / overzicht met servernaam en status]
- Back-upcontrole : [Geslaagd / waarschuwing met ticketnummer]

4. GEPLANDE WIJZIGINGEN (CHANGES) EN ONDERHOUD
- [CHG-nummer] | [tijdvenster] | [verwachte impact voor gebruikers]

5. BEREIKBAARHEID EN BIJZONDERHEDEN
- Wachtdienst 2e lijn : [naam + telefoonnummer]
- Escalatiecontact    : [naam teamleider of duty manager]
- Opmerkingen         : [bijv. aangekondigde netwerkwerkzaamheden of leveranciersstoring]
```

## Voorbeeld

Onderstaand voorbeeld toont een ingevulde overdracht van de late dagdienst naar de avond- en nachtwachtdienst.

```text output
[DIENSTOVERDRACHT CHECKLIST]
Datum / Tijd     : 2026-12-02 17:30
Overgedragen door: L. Hendriks (1e lijn)
Overgenomen door : M. Koster (Wachtdienst 2e lijn)

1. KRITIEKE INCIDENTEN (P1 / P2 / VIP)
- INC-2026-0431 (P2) | Hoge schijfbelasting op SRV-01.contoso.local (10.20.10.5),
  logrotatie gestart door 2e lijn; volgende controle om 19:00 uur.

2. SLA-RISICO'S EN TERUGBELAFSPRAKEN
- INC-2026-0419 | Melder j.bakker@contoso.local krijgt morgen om 09:00 uur vervolgupdate.
- Geen openstaande terugbelafspraken meer voor vanavond.

3. MONITORING EN BACK-UPSTATUS
- Kritieke alerts : 1 waarschuwing op schijf D: van SRV-01 (gekoppeld aan INC-2026-0431).
- Back-upcontrole : Nachtelijke back-up van 01:00 uur gepland; geen eerdere fouten.

4. GEPLANDE WIJZIGINGEN (CHANGES) EN ONDERHOUD
- CHG-2026-0108 | 22:00 - 23:00 uur | Firmware-update firewall hoofdkantoor (korte onderbreking VPN).

5. BEREIKBAARHEID EN BIJZONDERHEDEN
- Wachtdienst 2e lijn : M. Koster (06-87654321) - telefoondoorverwijzing getest om 17:25.
- Escalatiecontact    : P. Vermeer (Duty Manager)
- Opmerkingen         : Gebruikers vooraf per mail geinformeerd over CHG-2026-0108.
```

## Veelvoorkomende fouten

- Alleen mondeling overdragen aan het bureau zonder het logboek bij te werken, waardoor details bij een tweede wissel verdwijnen.
- Openstaande tickets op naam van een vertrekkende medewerker laten staan terwijl de afgesproken terugbeltijd binnen de volgende dienst valt.
- Vergeten te testen of de doorschakeling naar het wachtdienstnummer en de alarmeringsapp actief zijn voordat de dagdienst afsluit.
- Geplande wijzigingen niet melden bij de dagstart, waardoor de eerste lijn bij meldingen onnodig een nieuwe storing onderzoekt.

## Controle achteraf

- Bevestig dat de opkomende medewerker of wachtdienst de overdracht expliciet heeft gelezen en geaccepteerd.
- Controleer of de status van alle overgedragen tickets in het ITSM-systeem overeenkomt met het overdrachtslogboek.
- Test bij een wachtdienstoverdracht kort het doorschakelnummer en controleer of meldingen uit het monitoringsysteem binnenkomen.
