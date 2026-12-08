---
id: servicedesk-topdesk-sjabloonmelding-standaardaanvraag
title: TOPdesk sjabloonmeldingen inrichten en gebruiken voor standaardaanvragen
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Standaardiseer terugkerende servicedeskaanvragen met sjabloonmeldingen in TOPdesk zodat verplichte gegevens direct compleet zijn.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, sjabloonmelding, standaardaanvraag, service request, formulier, Self-Service Portal, SSP, servicemanagement, werkinstructie, invulvelden, servicedesk, ITIL]
wp: [B1-K1-W1, B1-K1-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-kennisitems-standaardantwoorden-selfservice, servicedesk-topdesk-rapportage-first-time-fix-verbeteren, servicedesk-topdesk-heropenen-versus-nieuwe-melding]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een sjabloonmelding (ook wel standaardmelding of formulier in de Self-Service Portal) leg je veelvoorkomende standaardaanvragen in TOPdesk uniform vast. Daardoor hoeven behandelaars minder na te vragen, komen aanvragen direct bij de juiste behandelaarsgroep terecht en blijft de doorlooptijd voorspelbaar.

> [!VERIFIEER]
> Veldnamen, modulelabels en rechten (zoals `Sjabloon`, `Standaardmelding`, `Self-Service Portal` of `Meldingsoort`) kunnen per TOPdesk-inrichting en organisatie verschillen. Controleer altijd de lokale werkafspraken.

## Wanneer een sjabloonmelding inzetten

Een sjabloonmelding is bedoeld voor herhaalbare, laag-risico standaardaanvragen (*service requests*), zoals maptoegang, een gedeelde mailbox, extra randapparatuur of een standaard softwarepakket. Voor storingen (incidenten) gebruik je een reguliere incidentregistratie met impact- en urgentiebepaling.

| Veld in TOPdesk | Ingevuld door | Functie in het proces |
| --- | --- | --- |
| `Meldingsoort` | Sjabloon (vast) | Onderscheidt een `Aanvraag` van een `Incident` in rapportages |
| `Categorie` en `Subcategorie` | Sjabloon (vast) | Stuurt automatische rapportage en kennissuggesties aan |
| `Behandelaarsgroep` | Sjabloon (vast) | Routeert het ticket zonder handmatig doorzetten naar het juiste team |
| `Prioriteit` / `Streeftijd` | Sjabloon (vast) | Koppelt de afgesproken SLA-doorlooptijd aan de aanvraag |
| `Omschrijving` (invulvragen) | Aanmelder of baliemedewerker | Dwingt verplichte details af, zoals gebruikersnaam, rechten en goedkeurder |
| `Object` / `Asset` | Aanmelder of behandelaar | Koppelt werkplek, laptop of licentie aan de CMDB voor beheer |

## Werkwijze en praktijksjabloon

1. Controleer of voor de aanvraag al een bestaand sjabloon beschikbaar is in TOPdesk (`Nieuwe melding uit sjabloon` of via de Self-Service Portal).
2. Kies het juiste sjabloon zodat categorie, prioriteit en behandelaarsgroep automatisch gevuld worden.
3. Vul samen met de aanmelder alle verplichte invulvelden in en laat geen open plekken achter.
4. Controleer of voorafgaande goedkeuring (bijvoorbeeld van een afdelingsmanager of gegevenseigenaar) vereist is en koppel deze als bijlage of autorisatiestap.
5. Sla de melding op, deel het meldingsnummer met de aanmelder en geef de verwachte streeftijd door.

```text safe
=== SJABLOON STANDAARDAANVRAAG: TOEGANG GEDEELDE MAP / MAILBOX ===
Meldingsoort     : Aanvraag (Service Request)
Categorie        : Werkplek en Toegang
Subcategorie     : Rechten en Mappen
Behandelaarsgroep: Servicedesk 1e lijn (of Werkplekbeheer)
Prioriteit       : P4 - Standaardaanvraag (streeftijd 2 werkdagen)

Verplichte invulvragen:
1. Naam en gebruikersnaam medewerker : [Voornaam Achternaam / gebruikersnaam]
2. Pad gedeelde map of e-mailadres   : [\\fileserver\afdeling\map of mailbox@bedrijf.nl]
3. Gewenst recht                     : [Lezen / Lezen en schrijven / Verzenden namens]
4. Ingangsdatum en einddatum         : [dd-mm-jjjj / permanent of tijdelijk]
5. Naam goedkeurende eigenaar        : [Naam leidinggevende of mapeigenaar]
6. Goedkeuring toegevoegd            : [Ja, e-mail als bijlage / Via TOPdesk autorisatie]
```

## Voorbeeld

Hieronder staat een volledig geregistreerde standaardaanvraag op basis van een sjabloonmelding in TOPdesk.

```text output
Meldingsnummer   : M2612-0142
Aanmelder        : S. van Dijk (Financien)
Sjabloon         : Aanvraag rechten gedeelde map
Meldingsoort     : Aanvraag
Categorie        : Werkplek en Toegang > Rechten en Mappen
Status           : In behandeling
Behandelaarsgroep: Servicedesk 1e lijn
Streeftijd       : 08-12-2026 16:00

Verzoek:
1. Medewerker   : M. Bakker (mbakker)
2. Doelmap      : \\fs01.bedrijf.local\Financien\Facturen2026
3. Recht        : Lezen en schrijven
4. Periode      : Per 07-12-2026, permanent
5. Eigenaar     : R. Hendriks (Teamleider Financien)
6. Goedkeuring  : Akkoord ontvangen via bijlage akkoord-hendriks.msg

Actie:
- Gebruiker mbakker toegevoegd aan AD-beveiligingsgroep SG-FS-Financien-Facturen-RW.
- Aanmelder geinformeerd dat heraanmelden nodig is om het nieuwe groepstoken te laden.
```

## Veelvoorkomende fouten

- Een standaardaanvraag als `Incident` boeken waardoor storingsrapportages en SLA-statistieken vervuild raken.
- Verplichte vragen uit het sjabloon overslaan en de melding toch doorzetten naar de tweedelijn, met onnodige vertraging tot gevolg.
- Rechten toekennen zonder vastgelegde goedkeuring van de eigenaar, wat een risico vormt bij audits en informatiebeveiliging.
- Voor elke kleine uitzondering een los nieuw sjabloon maken waardoor het overzicht in de Self-Service Portal onbruikbaar wordt.

## Controle achteraf

- Controleer of `Meldingsoort`, `Categorie` en `Subcategorie` overeenkomen met de standaardaanvraag.
- Bevestig dat alle verplichte sjabloonvragen zijn ingevuld en dat eventuele goedkeuring aantoonbaar is vastgelegd.
- Verifieer na uitvoering of de gebruiker daadwerkelijk toegang of het aangevraagde middel heeft ontvangen voordat je de melding afmeldt.
---
id: servicedesk-topdesk-streeftijd-waarschuwing-actieplan
title: TOPdesk streeftijd bewaken en actieplan bij dreigende SLA-overschrijding
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Herken tijdig waarschuwingen op de streeftijd in TOPdesk en voorkom SLA-overschrijding met een vast escalatie- en communicatieplan.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, streeftijd, SLA, SLA-overschrijding, escalatie, waarschuwing, doorlooptijd, reactietijd, oplostijd, prioriteit, wachtstatus, servicedesk]
wp: [B1-K1-W2, B1-K2-W2]
related: [topdesk-sla-statussen-doorlooptijd-bewaken, sla-kpi-afspraken, servicedesk-topdesk-koppeling-leverancier-ticketnummer, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door openstaande meldingen in TOPdesk actief op streeftijd te bewaken, signaleer je knelpunten voordat de afgesproken SLA-oplostijd verloopt. Met een vast actieplan escaleer je op tijd en houd je de aanmelder professioneel op de hoogte.

> [!VERIFIEER]
> Statusnamen (zoals `Wachten op gebruiker` of `Wachten op leverancier`), kleurindicatoren en regels voor het pauzeren van de SLA-klok verschillen per TOPdesk-inrichting. Controleer altijd welke statussen de streeftijd daadwerkelijk pauzeren.

## Signalering en drempelwaarden

In TOPdesk krijgt elke melding op basis van prioriteit en dienstverleningsafspraak een streeftijd. Via een persoonlijk of teamoverzicht gesorteerd op `Streeftijd` zie je direct welke tickets als eerste aandacht vragen. Let erop dat de SLA-klok alleen stilstaat bij geconfigureerde wachtstatussen en niet zomaar wanneer je een bericht stuurt.

| Voortgang streeftijd | Signaal in overzicht | Verplichte actie servicedesk |
| --- | --- | --- |
| Onder 50 procent | Normaal (groen) | Reguliere afhandeling volgens prioriteit en wachtrij |
| 50 tot 75 procent | Aandachtspunt | Controleer of alle diagnose-informatie compleet is en of voortgang zichtbaar is |
| 75 tot 90 procent | Waarschuwing (oranje) | Neem contact op met de behandelaar, schakel bij blokkade een senior of tweedelijn in en stuur een voortgangsupdate |
| 90 tot 100 procent | Kritiek (rood risico) | Escaleer direct naar teamleider of servicemanager en spreek een concrete noodoplossing (workaround) af |
| Boven 100 procent | Overschreden (rood) | Informeer aanmelder met nieuwe realistische verwachte oplostijd en noteer de oorzaak van de overschrijding |

## Actieplan en escalatiesjabloon

1. Open minimaal twee keer per dagdeel het TOPdesk-overzicht met openstaande meldingen van jouw groep, gesorteerd op oplopende `Streeftijd`.
2. Inspecteer elke melding boven de waarschuwingsgrens op laatste actie, huidige behandelaar en eventuele blokkades.
3. Bepaal of een directe *workaround* mogelijk is zodat de gebruiker verder kan werken terwijl de definitieve oplossing loopt.
4. Escaleer functioneel (naar tweedelijn of specialist) bij technische blokkades, of hiërarchisch (naar teamleider) bij capaciteitsgebrek.
5. Leg elke escalatie en iedere terugkoppeling aan de aanmelder met tijdstip vast in het actieveld van de melding.

```text safe
=== ESCALATIE- EN VOORTGANGSNOTITIE STREEFTIJD ===
Meldingsnummer      : [MJJMM-XXXX]
Prioriteit / SLA    : [P2 - Hoog / streeftijd dd-mm-jjjj uu:mm]
Huidige voortgang   : [Bijv. 80 procent van streeftijd verstreken]
Reden vertraging    : [Korte feitelijke oorzaak zonder verwijten]
Uitgevoerde stappen : [Samenvatting diagnose en al geteste acties]
Gevraagde actie     : [Concrete vraag aan 2e lijn of teamleider]
Workaround actief   : [Ja: korte omschrijving / Nee]
Update aanmelder    : [Verstuurd op dd-mm-jjjj uu:mm met nieuw contactmoment]
```

## Voorbeeld

Onderstaand logboek laat zien hoe een eerstelijnsmedewerker ingrijpt bij 80 procent van de streeftijd voor een P2-storing.

```text output
[Overzicht: Open meldingen - Gesorteerd op Streeftijd]
M2612-0205 | P2 Hoog | VPN-storing thuiswerkers afdeling Verkoop | Streeftijd: 06-12-2026 14:00 (80% verstreken)

[Actieveld M2612-0205 - 06-12-2026 13:10 door J. Vermeer]
Waarschuwing streeftijd (nog 50 min resterend).
- Status gecontroleerd: melding staat nog ongeclaimd in wachtrij Netwerkbeheer.
- Telefonisch geescaleerd met senior netwerkbeheerder (L. de Groot); hij pakt de melding direct op.
- Workaround gecontroleerd: webmail en Microsoft Teams via browser werken wel; gedeeld met aanmelder.
- Voortgangsbericht verzonden aan aanmelder P. Janssen met belofte voor volgende update uiterlijk 13:50.

[Statuswijziging - 06-12-2026 13:12]
Behandelaar gewijzigd naar: L. de Groot (Netwerkbeheer)
Prioriteit: P2 Hoog (ongewijzigd)
```

## Veelvoorkomende fouten

- De melding ten onrechte op `Wachten op gebruiker` zetten alleen om de SLA-klok te pauzeren terwijl er nog geen duidelijke vraag bij de gebruiker ligt.
- Wachten tot de streeftijd al is overschreden voordat je de tweedelijn of teamleider inschakelt.
- Alleen intern escaleren en vergeten de aanmelder proactief een nieuwe verwachting te geven.
- De prioriteit handmatig verlagen om een rode status te verbergen; dit vervalst de SLA-rapportage en schendt werkafspraken.

## Controle achteraf

- Controleer of de melding na escalatie daadwerkelijk op naam van een actieve behandelaar staat in plaats van alleen op een groepsnaam.
- Verifieer dat de aanmelder een bericht heeft ontvangen met een concreet volgend contactmoment.
- Controleer na oplossing of bij een eventuele overschrijding de oorzaak kort is vastgelegd voor periodieke SLA-evaluatie.
---
id: servicedesk-topdesk-koppeling-leverancier-ticketnummer
title: Leveranciersmeldingen en externe ticketnummers koppelen in TOPdesk
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Registreer leveranciersverwijzingen, externe ticketnummers en afspraken gestructureerd in TOPdesk voor volledige regie op uitbestede meldingen.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, leverancier, extern ticketnummer, supplier, derde lijn, escalatie, wachtstatus, OLA, SLA, opvolging, case-nummer, servicedesk]
wp: [B1-K1-W2, B1-K2-W2]
related: [topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-streeftijd-waarschuwing-actieplan, topdesk-meldingen-registreren-eerste-tweedelijn, sla-kpi-afspraken]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een storing of aanvraag bij een externe leverancier (derdelijn) wordt neergelegd, blijft de eigen servicedesk het vaste aanspreekpunt voor de gebruiker. Door de leverancier en het externe ticketnummer gestructureerd in TOPdesk vast te leggen, houd je zicht op voortgang, levertijden en contractafspraken.

> [!VERIFIEER]
> Veldnamen zoals `Leverancier`, `Extern nummer`, `Status: Wachten op leverancier` en `Vervolgdatum` kunnen per TOPdesk-omgeving anders heten of op een ander tabblad staan. Raadpleeg de lokale TOPdesk-handleiding.

## Regie houden bij uitbesteding

Uitbesteden aan een leverancier betekent nooit dat een melding uit beeld mag verdwijnen. De eindgebruiker kent alleen het interne TOPdesk-meldingsnummer en verwacht updates van de servicedesk. Bovendien moet elke collega direct kunnen terugvinden onder welk casenummer de leverancier werkt, welke diagnose al is gedeeld en wanneer er gerappelleerd moet worden.

| Gegeven | Veld in TOPdesk | Waarom verplicht vastleggen |
| --- | --- | --- |
| Naam leverancier | `Leverancier` (of behandelaarsgroep) | Maakt filteren en rapporteren per externe partij mogelijk |
| Extern ticketnummer | `Extern nummer` | Voorkomt dubbel aanmelden en versnelt bellen of mailen met de leverancier |
| Status | `Wachten op leverancier` | Maakt duidelijk waar de bal ligt en past eventueel de juiste SLA-pauzeregel toe |
| Vervolgdatum / rappel | `Vervolgdatum` of agenda-actie | Zorgt dat een stilvallend leveranciersticket automatisch terugkomt op de werklijst |
| Overgedragen diagnose | `Actieveld` | Voorkomt dat de gebruiker twee keer dezelfde vragen moet beantwoorden |
| Afgesproken reactietijd | `Actieveld` | Maakt toetsing aan het leverancierscontract (UC) mogelijk |

## Werkwijze en overdrachtssjabloon

1. Verzamel eerst alle vereiste gegevens voor de leverancier, zoals serienummer, foutmelding, tijdstip, screenshots en al uitgevoerde eigen testen.
2. Meld het incident aan via het leveranciersportaal, per e-mail of telefonisch en vraag direct om een bevestigd extern ticketnummer.
3. Vul in TOPdesk de velden `Leverancier` en `Extern nummer` in en zet de status op `Wachten op leverancier`.
4. Noteer in het actieveld een korte samenvatting van de overdracht, de contactpersoon en de afgesproken terugkoppeltijd.
5. Stel een concrete `Vervolgdatum` in (bijvoorbeeld na 4 uur bij hoge prioriteit of na 1 werkdag bij normale prioriteit) en informeer de aanmelder.

```text safe
=== OVERDRACHT LEVERANCIER (DERDELIJN) ===
Leverancier         : [Naam externe leverancier]
Extern ticketnummer : [Bijv. INC-994821 / CASE-2026-441]
Kanaal en contact   : [Portaal / Telefoon / E-mail + naam medewerker]
Tijdstip aangemeld  : [dd-mm-jjjj uu:mm]
Contract / afspraak : [Bijv. Next Business Day on-site / reactie binnen 4 uur]
Gedeelde gegevens   : [Serienummer, foutcode, tijdstip storing, eigen testen]
Volgende controle   : [dd-mm-jjjj uu:mm - rappelleren bij geen reactie]
Aanmelder bericht   : [Ja, geinformeerd over doorzetting en verwachte update]
```

## Voorbeeld

Hieronder zie je een voorbeeld van een TOPdesk-melding die correct aan een externe netwerkleverancier is gekoppeld.

```text output
Meldingsnummer      : M2612-0318
Korte omschrijving  : Hoofdverbinding vestiging Zwolle valt periodiek weg
Leverancier         : FiberConnect Zakelijk B.V.
Extern nummer       : FC-2026-88412
Status              : Wachten op leverancier
Vervolgdatum        : 06-12-2026 15:00

[Actieveld - 06-12-2026 11:20 door K. Molenaar]
Storing gemeld bij FiberConnect Zakelijk (klantnummer 40192, lijn-ID ZW-014).
- Eigen controle afgerond: lokale firewall herstart en SFP-module gecontroleerd; geen lokale fouten.
- Extern ticketnummer ontvangen: FC-2026-88412 (behandelaar leverancier: NOC-team).
- Leverancier voert lijnmeting uit en koppelt uiterlijk 15:00 terug.
- Locatiemanager vestiging Zwolle geinformeerd; 4G-failover is actief als workaround.
```

## Veelvoorkomende fouten

- Het externe ticketnummer alleen in een persoonlijke mailbox bewaren in plaats van in het TOPdesk-veld `Extern nummer`.
- Een melding op `Wachten op leverancier` zetten zonder `Vervolgdatum`, waardoor het ticket weken blijft liggen.
- De aanmelder zelf naar de leverancier laten bellen terwijl de servicedesk regiehouder is, wat leidt tot dubbele tickets en verwarring.
- De TOPdesk-melding al afmelden zodra de leverancier meldt dat het opgelost is, zonder eerst bij de eindgebruiker te verifiëren of de dienst weer werkt.

## Controle achteraf

- Controleer of `Leverancier`, `Extern nummer` en `Vervolgdatum` zichtbaar en juist zijn ingevuld in de melding.
- Verifieer na terugkoppeling van de leverancier samen met de aanmelder of het probleem daadwerkelijk is verholpen.
- Noteer de definitieve oorzaak en oplossing van de leverancier in TOPdesk voordat je de melding afmeldt, zodat dit bruikbaar blijft voor probleembeheer.
---
id: servicedesk-topdesk-heropenen-versus-nieuwe-melding
title: TOPdesk melding heropenen of een nieuwe melding aanmaken
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Beslis correct tussen het heropenen van een afgemelde TOPdesk-melding en het registreren van een nieuwe melding zonder rapportagevervuiling.
kind: reference
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, heropenen, reopen, nieuwe melding, afgemeld, gesloten, SLA-meting, incidentbeheer, probleembeheer, ticketkwaliteit, servicedesk, ITIL]
wp: [B1-K1-W1, B1-K1-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-probleembeheer-bekende-fouten-koppelen, servicedesk-topdesk-rapportage-first-time-fix-verbeteren, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een juiste keuze tussen het heropenen van een bestaande melding en het aanmaken van een nieuwe melding houdt de meldingshistorie betrouwbaar. Daarmee voorkom je vertekende SLA-doorlooptijden, verkeerde First Time Fix-cijfers en gemiste terugkerende problemen.

> [!VERIFIEER]
> De exacte heropeningstermijn (bijvoorbeeld 3 of 5 werkdagen na afmelden), statusnamen (`Afgemeld`, `Gesloten`, `Heropend`) en rechten om te heropenen verschillen per TOPdesk-inrichting. Controleer altijd het interne procesbeleid.

## Besliscriteria voor heropenen of nieuw registreren

In veel TOPdesk-inrichtingen kent een melding eerst de status `Afgemeld` (waarin heropenen nog mogelijk is) en gaat deze na een vaste periode automatisch naar `Gesloten` (definitief vergrendeld). Heropen een melding uitsluitend als de oorspronkelijke oplossing niet heeft gewerkt voor exact dezelfde storing. Registreer een nieuwe melding wanneer er sprake is van een andere oorzaak, een vervolgvraag of een melding die na geruime tijd opnieuw optreedt.

| Praktijksituatie | Juiste keuze | Onderbouwing |
| --- | --- | --- |
| Zelfde storing keert binnen enkele uren of binnen de afmeldtermijn direct terug | Heropenen | De geboden oplossing werkte niet; het incident was inhoudelijk nog niet opgelost |
| Gebruiker reageert op afmeldmail met een nieuwe, losstaande IT-vraag | Nieuwe melding | Ander onderwerp, andere categorie en eigen SLA-streeftijd nodig |
| Zelfde fout treedt na twee weken stabiel werken opnieuw op | Nieuwe melding met koppeling | Oorspronkelijke storing was opgelost; nieuwe registratie maakt herhaling zichtbaar voor probleembeheer |
| Melding staat al op definitief `Gesloten` | Nieuwe melding met verwijzing | Gesloten tickets zijn afgerond voor rapportage; verwijs naar het oude meldingsnummer |
| Gebruiker vraagt om extra uitbreiding bovenop een afgeronde standaardaanvraag | Nieuwe melding | Betreft een nieuwe aanvraag met eigen goedkeuring en doorlooptijd |

## Werkwijze en notitiesjabloon

1. Lees eerst de oorspronkelijke melding en de geregistreerde oplossing volledig door.
2. Toets de melding aan de beslistabel: gaat het om exact hetzelfde onopgeloste incident binnen de heropeningstermijn, of om iets nieuws.
3. Bij heropenen: zet de status terug naar `In behandeling` (of `Heropend`), noteer expliciet waarom de vorige oplossing niet voldeed en controleer of tweedelijnsonderzoek nodig is.
4. Bij een nieuwe melding: registreer een schoon ticket met juiste categorie en prioriteit, en vermeld het vorige meldingsnummer (of koppel beide meldingen in TOPdesk).
5. Informeer de aanmelder helder over het meldingsnummer waaronder verder wordt gewerkt.

```text safe
=== NOTITIE HEROPENING OF KOPPELING NIEUWE MELDING ===
Keuze                : [Heropend / Nieuwe melding aangemaakt]
Gerelateerde melding : [Oorspronkelijk meldingsnummer, bijv. M2612-0089]
Reden keuze          : [Bijv. Oplossing niet effectief binnen 24 uur / Nieuw losstaand verzoek]
Nieuwe waarneming    : [Wat er nu gebeurt, foutmelding en tijdstip]
Vervolgactie         : [Bijv. Doorgezet naar 2e lijn voor diepere analyse / Gekoppeld aan probleem]
```

## Voorbeeld

Hieronder staan twee korte registraties: een terechte heropening en een terechte nieuwe melding met verwijzing.

```text output
--- Situatie A: Terechte heropening ---
Meldingsnummer : M2612-0089 (Status: Afgemeld -> Heropend)
Notitie        : Gebruiker meldt 3 uur na afmelden dat Outlook opnieuw vastloopt bij het openen van bijlagen.
                 Eerdere actie (profiel opnieuw aangemaakt) heeft de storing niet verholpen.
Vervolgactie   : Melding heropend en met logbestanden overgedragen aan Werkplekbeheer (2e lijn).

--- Situatie B: Nieuwe melding met verwijzing ---
Meldingsnummer : M2612-0411 (Nieuw aangemaakt; verwijst naar gesloten melding M2611-0812)
Notitie        : Printer op 2e verdieping geeft opnieuw papierstoring 13.B2 na 3 weken storingsvrij werken.
                 Oorspronkelijke melding M2611-0812 is gesloten; nieuw ticket aangemaakt voor trendbewaking.
Vervolgactie   : Gekoppeld aan bekend probleem P2611-004 zodat leverancier fuserunit kan vervangen.
```

## Veelvoorkomende fouten

- Een oude melding uit een vorige maand heropenen voor een nieuwe vraag, waardoor de gemeten oplostijd kunstmatig naar weken springt.
- Steeds een nieuwe melding aanmaken terwijl een oplossing dezelfde dag nog faalde, waardoor de kwaliteit van de eerstelijns afhandeling kunstmatig te hoog lijkt.
- Vergeten het oude meldingsnummer te vermelden bij een terugkerende storing, waardoor probleembeheer het patroon mist.
- Een heropende melding zonder nieuwe diagnose opnieuw met dezelfde standaardstap afmelden.

## Controle achteraf

- Controleer bij een heropende melding of de reden van heropening duidelijk in het actieveld staat en of de juiste behandelaar is gekoppeld.
- Controleer bij een nieuwe melding of de verwijzing naar het eerdere meldingsnummer is opgenomen en of categorie en prioriteit kloppen.
- Bevestig dat de aanmelder weet welk meldingsnummer actief is voor verdere communicatie.
---
id: servicedesk-topdesk-rapportage-first-time-fix-verbeteren
title: First Time Fix meten en verbeteren met TOPdesk-rapportages
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Analyseer het First Time Fix-percentage in TOPdesk-rapportages en zet uitkomsten om in gerichte verbeteracties voor de eerstelijns servicedesk.
kind: reference
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, First Time Fix, FTF, FCR, rapportage, KPI, selectie, shift-left, kennisbank, eerstelijn, kwaliteitsverbetering, servicedesk]
wp: [B1-K1-W2, B1-K2-W2]
related: [sla-kpi-afspraken, topdesk-kennisitems-standaardantwoorden-selfservice, servicedesk-topdesk-sjabloonmelding-standaardaanvraag, topdesk-probleembeheer-bekende-fouten-koppelen]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een First Time Fix-rapportage (FTF) in TOPdesk meet je welk aandeel van de geschikte meldingen direct door de eerstelijns servicedesk wordt opgelost zonder doorzetting naar de tweedelijn. Door deze cijfers per subcategorie te analyseren, voer je gericht verbeteringen door (*shift-left*), zoals betere kennisitems, sjabloonmeldingen of aanvullende eerstelijnsrechten.

> [!VERIFIEER]
> Rapportagenamen, selectievelden en definities (zoals `First Time Fix`, `First Call Resolution` of `Direct door 1e lijn opgelost`) verschillen per TOPdesk-inrichting. Controleer altijd welke meldingstypen in jouw organisatie worden meegeteld.

## Wat First Time Fix meet en hoe je vervuiling voorkomt

De basisformule voor First Time Fix is: `(aantal door 1e lijn opgeloste meldingen / totaal aantal geschikte 1e-lijnsmeldingen) x 100 procent`. Voor een eerlijke meting filter je meldingen weg die per definitie nooit door de eerstelijn kunnen worden opgelost, zoals fysieke hardwarevervanging door een leverancier of complexe netwerkwijzigingen. Kijk altijd naar FTF in combinatie met heropeningen en klanttevredenheid, zodat snelheid nooit ten koste gaat van kwaliteit.

| Patroon in TOPdesk-rapportage | Mogelijke oorzaak | Concrete verbeteractie |
| --- | --- | --- |
| Lage FTF op een veelvoorkomende subcategorie | Eerstelijn mist rechten of duidelijke werkinstructie | Maak een kennisitem met stappenplan en bespreek gerichte rechtenuitbreiding met tweedelijn |
| Hoge doorzetting met opmerking "informatie ontbreekt" | Onvolledige intake bij aanname | Bouw een sjabloonmelding met verplichte diagnosevragen |
| Hoge FTF maar tegelijk hoog percentage heropeningen | Meldingen worden te snel afgemeld zonder controle | Voeg verificatiestap met gebruiker toe voordat een melding wordt afgemeld |
| Piek in doorgezette incidenten op een specifieke applicatie | Onderliggende bekende fout of defecte update | Koppel meldingen aan probleembeheer en publiceer een workaround in de kennisbank |
| Grote verschillen in FTF tussen medewerkers onderling | Ongelijk kennisniveau of onbekendheid met standaardantwoorden | Organiseer korte kennissessies en koppel nieuwe collega's aan een ervaren behandelaar |

## Verbetercyclus en rapportagesjabloon

1. Maak in TOPdesk een maandselectie op afgemelde eerstelijnsincidenten en sluit standaardwijzigingen en geplande projecttaken uit.
2. Groepeer de niet-FTF-meldingen op `Categorie` en `Subcategorie` en bepaal de top 5 van meest doorgezette onderwerpen.
3. Lees per onderwerp uit de top 5 een steekproef van vijf tot tien meldingen om de werkelijke reden van doorzetten te achterhalen.
4. Kies per oorzaak een concrete *shift-left*-maatregel: een nieuw kennisitem, een sjabloonmelding, extra rechten of een probleemmelding.
5. Evalueer na een maand in dezelfde TOPdesk-rapportage of het FTF-percentage voor die subcategorie stijgt zonder dat heropeningen toenemen.

```text safe
=== MAANDANALYSE FIRST TIME FIX (FTF) ===
Periode                  : [Maand / jaar]
Selectiefilter TOPdesk   : [Afgeronde incidenten 1e lijn, excl. leveranciershardware]
Totaal geschikte tickets : [Aantal]
Direct opgelost (1e lijn): [Aantal]
Gemeten FTF-percentage   : [Percentage] (Doelstelling: [Bijv. 75%])
Heropeningspercentage    : [Percentage]

Top 3 doorgezette subcategorieen:
1. [Subcategorie] - [Aantal] doorgezet - Oorzaak: [Rechten / Kennis / Bug] - Actie: [Concreet]
2. [Subcategorie] - [Aantal] doorgezet - Oorzaak: [Rechten / Kennis / Bug] - Actie: [Concreet]
3. [Subcategorie] - [Aantal] doorgezet - Oorzaak: [Rechten / Kennis / Bug] - Actie: [Concreet]
```

## Voorbeeld

Onderstaand rapportageoverzicht toont hoe een servicedesk de maandelijkse FTF-uitkomsten vertaalt naar concrete verbeteracties.

```text output
TOPdesk Rapportage: First Time Fix - November 2026
Selectie : Meldingsoort = Incident | Startgroep = Servicedesk 1e lijn | Status = Afgemeld/Gesloten
---------------------------------------------------------------------------------------------
Totaal meldingen       : 420
Direct door 1e lijn    : 294  (FTF: 70,0% | Doelstelling: 75,0%)
Doorgezet naar 2e lijn : 126  (30,0%)
Heropend na afmelden   : 14   (3,3%)

Top 3 doorgezette subcategorieen:
1. MFA en Inloggen (34x doorgezet)
   Oorzaak : 1e lijn had geen rol om MFA-methode te resetten in Entra ID.
   Actie   : Rol Authentication Administrator beperkt toegekend + kennisitem KI-0412 gepubliceerd.
2. Gedeelde mailboxen (22x doorgezet)
   Oorzaak : Aanvragen bevatten vaak geen goedkeuring en werden daarom doorgezet.
   Actie   : Sjabloonmelding met verplichte goedkeuringsvraag live gezet in Self-Service Portal.
3. Boekhoudpakket foutcode E-402 (18x doorgezet)
   Oorzaak : Terugkerende applicatiefout na maandupdate.
   Actie   : Probleem P2611-009 aangemaakt en tijdelijke cache-reset gedeeld met 1e lijn.
```

## Veelvoorkomende fouten

- Sturen op een hoog FTF-percentage zonder naar het heropeningspercentage te kijken, waardoor medewerkers meldingen voortijdig afmelden.
- Alle meldingen (inclusief complexe tweedelijnswijzigingen) in de noemer laten staan, waardoor de KPI demotiverend laag en onbetrouwbaar wordt.
- Meldingen op de categorie `Overig` boeken, waardoor de top 5 van verbeterkansen onzichtbaar blijft in TOPdesk-rapportages.
- Wel maandelijks cijfers delen, maar geen concrete eigenaar en deadline aan de verbeteracties koppelen.

## Controle achteraf

- Controleer of de gebruikte TOPdesk-selectie elke maand exact dezelfde filters hanteert zodat trends betrouwbaar vergelijkbaar zijn.
- Verifieer of nieuwe kennisitems, sjabloonmeldingen of rechtenaanpassingen daadwerkelijk bij alle eerstelijnsmedewerkers bekend zijn.
- Meet in de volgende periode zowel de stijging van FTF als de stabiliteit van het heropeningspercentage en de gebruikerstevredenheid.
