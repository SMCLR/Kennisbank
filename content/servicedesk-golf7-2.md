---
id: servicedesk-topdesk-kennisitem-beoordelen-actualiteit-review
title: Kennisitems beoordelen op actualiteit en periodiek reviewen in TOPdesk
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Stappenplan om TOPdesk-kennisitems periodiek te controleren op juistheid, leesbaarheid, doelgroep en actualiteit.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, kennisitem, kennisbeheer, knowledge management, review, actualiteit, revisiedatum, selfservice, SSP, archiveren, versiebeheer, servicedesk]
wp: [B1-K2-W2, P2-K2-W2]
related: [topdesk-kennisitems-standaardantwoorden-selfservice, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-probleembeheer-bekende-fouten-koppelen, servicedesk-topdesk-categorie-subcategorie-zuiver-houden]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een gestructureerde review van kennisitems in TOPdesk houd je de kennisbank betrouwbaar voor zowel behandelaars als eindgebruikers op het Selfserviceportaal (SSP). Verouderde stappen, dode links of oude schermafbeeldingen zorgen voor verkeerde oplossingen en onnodige heropende meldingen.

> [!VERIFIEER]
> Veldnamen, statussen (zoals `Concept`, `Gepubliceerd`, `Te beoordelen` of `Gearchiveerd`) en workflowknoppen voor kennisbeheer kunnen per TOPdesk-inrichting en organisatie verschillen. Controleer altijd het lokale kennisbeheerproces van jouw servicedesk.

## Wanneer beoordeel je een kennisitem

Een kennisitem wordt op twee momenten gecontroleerd:

- **Periodieke review**: zodra de ingestelde revisie- of vervaldatum in TOPdesk nadert of is verlopen.
- **Gebeurtenisgestuurde review**: direct na een software-update, wijziging in beleid, negatieve feedback op het SSP of wanneer behandelaars merken dat een workaround niet meer werkt.

### Beoordelingscriteria en acties

| Onderdeel | Wat controleer je | Gewenste actie bij afwijking |
| :--- | :--- | :--- |
| Technische juistheid | Kloppen menupaden, commando's, foutmeldingen en systeemversies nog? | Stappen testen in actuele omgeving en tekst of screenshots bijwerken. |
| Doelgroep en zichtbaarheid | Staat interne behandelaarinformatie gescheiden van publieke SSP-tekst? | Gevoelige details (IP-adressen, admin-stappen) verplaatsen naar het interne veld. |
| Vindbaarheid | Sluiten titel, trefwoorden en gekoppelde categorie aan op hoe gebruikers zoeken? | Synoniemen, veelgebruikte foutteksten en juiste categorie toevoegen. |
| Gebruik en feedback | Hoe vaak is het item gekoppeld aan meldingen en welke beoordelingen zijn gegeven? | Bij lage score of herhaalde vragen de uitleg herschrijven en versimpelen. |
| Levensduur en status | Is de dienst, applicatie of workaround nog actief in gebruik? | Bij uitgefaseerde diensten de status op archief zetten in plaats van verwijderen. |

## Stappenplan voor een review

1. Open in de module **Kennisbeheer** het overzicht met items die op review staan of sorteer op vervaldatum.
2. Controleer eerst de gekoppelde dienst, applicatie en eigenaar (beheerder of kenniseigenaar).
3. Loop de beschreven oplossing stap voor stap na; voer risicovrije stappen bij voorkeur zelf uit op een testaccount.
4. Controleer alle links, bijlagen en schermafbeeldingen op leesbaarheid en geldigheid.
5. Verwerk verbeteringen, vul een korte wijzigingsnotitie in en schuif de volgende revisiedatum door (bijvoorbeeld 6 of 12 maanden, afhankelijk van hoe snel het onderwerp verandert).
6. Twijfel je over de technische juistheid? Zet het item op een beoordelingsstatus of wijs een taak toe aan de verantwoordelijke tweedelijns behandelaargroep voordat je opnieuw publiceert.

***

### Praktijksjabloon voor reviewnotitie in TOPdesk

```text safe
=== KENNISITEM REVIEW ===
Kennisitem-nummer : [KI-NUMMER]
Reviewer          : [NAAM BEHANDELAAR]
Datum review      : [JJJJ-MM-DD]
Aanleiding        : [Periodieke review / Wijziging / Gebruikersfeedback]

Gecontroleerd:
- Stappen en menupaden actueel      : [Ja / Bijgewerkt]
- Screenshots en links werkend      : [Ja / Vervangen / N.v.t.]
- Zichtbaarheid intern vs. SSP OK   : [Ja / Aangepast]
- Categorie en zoekwoorden passend  : [Ja / Aangevuld]

Besluit           : [Herpubliceren / Ter beoordeling 2e lijn / Archiveren]
Volgende review   : [JJJJ-MM-DD]
Samenvatting      : [Korte omschrijving van aanpassingen]
```

## Voorbeeld

```text output
=== KENNISITEM REVIEW ===
Kennisitem-nummer : KI 0418 - VPN verbinden vanaf thuiswerkplek
Reviewer          : S. Bakker (Servicedesk 1e lijn)
Datum review      : 2026-12-06
Aanleiding        : Periodieke review (revisiedatum 2026-12-10)

Gecontroleerd:
- Stappen en menupaden actueel      : Bijgewerkt (MFA-prompt toegevoegd na update)
- Screenshots en links werkend      : Vervangen (oude client-interface verwijderd)
- Zichtbaarheid intern vs. SSP OK   : Ja (interne DNS-check staat alleen in behandelaarveld)
- Categorie en zoekwoorden passend  : Aangevuld met 'thuiswerken' en 'verbindingsfout'

Besluit           : Herpubliceren
Volgende review   : 2027-06-06
Samenvatting      : Nieuwe schermafbeeldingen geplaatst en stap voor MFA-goedkeuring toegevoegd.
```

## Veelvoorkomende fouten

- **Blind de revisiedatum vooruitschuiven**: een item goedkeuren zonder de stappen of screenshots echt te controleren ondermijnt het vertrouwen in de kennisbank.
- **Interne informatie zichtbaar maken op het SSP**: servernamen, beheeraccounts of interne escalatiepaden mogen nooit in het publieke veld voor melders staan.
- **Verouderde items definitief verwijderen**: door te archiveren in plaats van te verwijderen blijft de historie van eerder gekoppelde meldingen intact.
- **Geen eigenaar raadplegen bij specialistische stof**: een eerstelijns medewerker mag tekstueel verbeteren, maar technische wijzigingen aan complexe infrastructuur moeten worden afgestemd met de inhoudelijk eigenaar.

## Controle achteraf

- Is de status correct ingesteld (`Gepubliceerd` of `Gearchiveerd`) en is de nieuwe revisiedatum gevuld?
- Ziet het kennisitem er op het Selfserviceportaal netjes en begrijpelijk uit zonder interne jargontermen?
- Zijn alle links en bijlagen getest zonder foutmelding?
- Is kort vastgelegd wie de review heeft uitgevoerd en wat er is gewijzigd?
---
id: servicedesk-topdesk-categorie-subcategorie-zuiver-houden
title: Categorie en subcategorie zuiver houden bij TOPdesk-meldingen
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Richtlijnen en beslisregels om categorieen en subcategorieen in TOPdesk consequent te kiezen en zuiver te houden voor SLA's en rapportages.
kind: reference
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, categorie, subcategorie, classificatie, meldingen, rapportage, trendanalyse, SLA, incident management, probleembeheer, servicedesk, datakwaliteit]
wp: [B1-K1-W2, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-behandelaargroep-werkverdeling-afspraken, topdesk-probleembeheer-bekende-fouten-koppelen]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door categorie en subcategorie in TOPdesk zorgvuldig en consequent te vullen blijven SLA-koppelingen, automatische routering en managementrapportages betrouwbaar. Een zuivere classificatie maakt het bovendien mogelijk om terugkerende storingen snel te herkennen voor probleembeheer.

> [!VERIFIEER]
> De exacte namen van categorieen, subcategorieen, meldingsoorten en verplichte velden worden per organisatie ingericht in TOPdesk. Raadpleeg altijd de eigen classificatielijst van jouw servicedesk voordat je een nieuwe melding afsluit.

## Waarom zuivere classificatie belangrijk is

In TOPdesk sturen **Categorie** en **Subcategorie** vaak meerdere processen tegelijk aan:

- **Rapportage en trendanalyse**: bij tien meldingen onder `Netwerk / Wi-Fi` valt een patroon direct op; staan ze verspreid onder `Werkplek / Overig`, dan blijft een structureel probleem onzichtbaar.
- **Routering en behandelaargroep**: veel inrichtingen koppelen een standaard behandelaargroep aan een subcategorie.
- **SLA en prioriteit**: afwijkende doorlooptijden hangen soms aan specifieke diensten of categorieen.
- **Kennisbeheer**: relevante kennisitems worden sneller voorgesteld als de categorie klopt met de werkelijke oorzaak.

## Beslisregels bij classificeren en herclassificeren

1. **Classificeer bij registratie op het best bekende symptoom**: als een gebruiker meldt dat een website niet opent, start je bij de meest logische categorie op basis van de eerste intake.
2. **Herclassificeer zodra de echte oorzaak bekend is**: blijkt tijdens de diagnose dat de oorzaak geen browserfout maar een verlopen VPN-certificaat is, pas dan categorie en subcategorie aan voordat je de melding afsluit.
3. **Vermijd verzamelbakken zoals `Overig` of `Algemeen`**: gebruik een restcategorie alleen als er aantoonbaar geen passende optie bestaat en geef dit signaal door aan de TOPdesk-beheerder.
4. **Splits aparte onderwerpen op**: meldt een gebruiker in een e-mail zowel een kapotte muis als een wachtwoordreset, maak dan twee losse meldingen met elk een eigen categorie.

### Veelvoorkomende classificatiefouten vergeleken met zuivere keuzes

| Situatie van de gebruiker | Vaak gekozen (onzuiver) | Zuivere keuze (voorbeeld) | Reden |
| :--- | :--- | :--- | :--- |
| Kan niet printen op 2e verdieping door vastgelopen spooler | `Werkplek / Overig` | `Printen / Netwerkprinter` | Maakt printerstoringen meetbaar per locatie of dienst. |
| E-mail op laptop synchroniseert niet door defecte netwerkkabel | `Applicaties / E-mail` | `Netwerk / Bekabeld netwerk` | De oorzaak zit in de netwerkverbinding, niet in de mailserver. |
| Gebruiker vraagt toegang tot gedeelde projectmap | `Werkplek / Bestanden` | `Toegang en rechten / Maprechten` | Scheidt autorisatieverzoeken van bestandsstoringen. |
| Laptop start traag op en muis hapert (twee losse klachten) | Een ticket onder `Hardware / Laptop` | Twee tickets: `Hardware / Laptop` en `Hardware / Randapparatuur` | Beide klachten hebben een eigen oorzaak en afhandeling. |

***

### Praktijksjabloon voor herclassificatie in het actieveld

```text safe
=== HERCLASSIFICATIE MELDING ===
Meldingnummer     : [M-NUMMER]
Oude classificatie: [OUDE CATEGORIE] / [OUDE SUBCATEGORIE]
Nieuwe keuze      : [NIEUWE CATEGORIE] / [NIEUWE SUBCATEGORIE]
Reden wijziging   : [Korte toelichting op gevonden oorzaak]
Impact op SLA     : [Geen / Streefdatum gecontroleerd]
Behandelaar       : [NAAM BEHANDELAAR]
```

## Voorbeeld

```text output
=== HERCLASSIFICATIE MELDING ===
Meldingnummer     : M2612 0184
Oude classificatie: Applicaties / Microsoft Outlook
Nieuwe keuze      : Account en toegang / Wachtwoord en MFA
Reden wijziging   : Outlook vroeg continu om inloggegevens door een geblokkeerde MFA-registratie na nieuwe telefoon.
Impact op SLA     : Geen (streefdatum blijft 2026-12-06 16:00)
Behandelaar       : R. de Vries (Servicedesk 1e lijn)
```

## Veelvoorkomende fouten

- **Standaard de eerste optie uit de lijst aanklikken**: dit vervuilt de statistieken en stuurt meldingen naar de verkeerde behandelaargroep.
- **Alleen bij aanmaken kiezen en nooit meer bijwerken**: tijdens onderzoek verandert het inzicht vaak van symptoom naar werkelijke oorzaak; zonder aanpassing bij afsluiting blijft de rapportage fout.
- **Geen onderscheid maken tussen incident en informatieverzoek**: naast categorie bepaalt ook de meldingsoort (storing versus verzoek) hoe cijfers worden geïnterpreteerd.
- **Meerdere oorzaken in een melding proppen**: dit maakt zowel de afhandeling als de eindclassificatie onbetrouwbaar.

## Controle achteraf

- Sluiten `Categorie` en `Subcategorie` aan op de werkelijke oorzaak in plaats van alleen het eerste symptoom?
- Is `Overig` of `Algemeen` vermeden waar een specifiekere subcategorie beschikbaar is?
- Is de meldingsoort (storing, verzoek, vraag) logisch in combinatie met de gekozen categorie?
- Zijn eventuele nevenverzoeken uit dezelfde e-mail of telefoonoproep apart geregistreerd?
---
id: servicedesk-topdesk-behandelaargroep-werkverdeling-afspraken
title: Werkverdeling en afspraken binnen behandelaargroepen in TOPdesk
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Praktische werkafspraken voor triage, wachtrijbeheer, oppakken op prioriteit en overdracht binnen en tussen behandelaargroepen in TOPdesk.
kind: reference
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, behandelaargroep, operator group, werkverdeling, wachtrij, queue, triage, dispatcher, overdracht, tweede lijn, werkafspraken, servicedesk]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-categorie-subcategorie-zuiver-houden, servicedesk-topdesk-escalatie-naar-security-team-draaiboek]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met duidelijke afspraken over behandelaargroepen, wachtrijen en overdrachten in TOPdesk voorkom je dat meldingen blijven liggen, dubbel worden opgepakt of heen en weer worden geschoven tussen teams. Zo werkt de hele servicedesk voorspelbaar binnen de afgesproken SLA-tijden.

> [!VERIFIEER]
> Namen van behandelaargroepen, overzichten (zoals `Mijn meldingen`, `Groepswachtrij` of `Niet toegewezen`) en triage-rollen verschillen per TOPdesk-inrichting. Stem deze afspraken altijd af met de teamleider of coordinator op jouw werkplek.

## Groepswachtrij versus persoonlijke toewijzing

In TOPdesk staat een melding op een **Behandelaargroep** en eventueel ook op een individuele **Behandelaar**:

- **Alleen op behandelaargroep (onverdeeld)**: het hele team ziet de melding in de groepswachtrij. Geschikt bij nieuwe binnenkomst, bij afwezigheid van een behandelaar of wanneer nog niemand is gestart.
- **Op behandelaargroep en behandelaar**: een collega is eigenaar van de volgende stap en verantwoordelijk voor voortgang en terugkoppeling aan de melder.

### Rollen en werkafspraken binnen een behandelaargroep

| Afspraakonderwerp | Praktische teamregel | Voorkomt dit probleem |
| :--- | :--- | :--- |
| Volgorde van oppakken | Werk op prioriteit en eerstvolgende streefdatum (FIFO binnen gelijke prioriteit). | Cherry-picking waarbij lastige tickets blijven liggen tot SLA-overschrijding. |
| Triage / dispatcher | Een aangewezen collega bewaakt nieuwe aanwas, urgente meldingen en juiste groepstoewijzing. | Urgente storingen die onopgemerkt onderaan de lijst blijven staan. |
| Eigenaarschap bij oppakken | Zet de melding direct op eigen naam en werk de status bij zodra je begint. | Twee behandelaars die tegelijk dezelfde gebruiker bellen. |
| Afwezigheid of einde dienst | Zet open urgente tickets terug naar de groep of draag ze warm over aan een collega. | Meldingen die dagen stilstaan omdat de behandelaar vrij of ziek is. |
| Doorzetten naar 2e lijn | Vul altijd diagnose, uitgevoerde tests en gevraagde actie in voordat je doorzet. | Pingpongen tussen 1e en 2e lijn door ontbrekende basisgegevens. |

## Richtlijnen voor een goede overdracht tussen groepen

1. **Verifieer de juiste doelgroep**: controleer of de gevraagde actie echt bij de ontvangende groep hoort (bijvoorbeeld `Werkplekbeheer` versus `Netwerkbeheer`).
2. **Maak de behandelaar leeg bij groepsoverdracht**: zet de melding op de nieuwe behandelaargroep zonder een willekeurige collega in te vullen, tenzij je die persoon vooraf hebt gesproken.
3. **Documenteer feiten, geen aannames**: vermeld exacte foutmeldingen, tijdstippen, objectnummer (CI), uitgevoerde controles en contactgegevens van de melder.
4. **Informeer de melder**: laat via het zichtbare actieveld weten dat het verzoek of de storing is overgedragen en wat de verwachte vervolgstap is.

***

### Praktijksjabloon voor interne overdrachtsnotitie

```text safe
=== INTERNE OVERDRACHT BEHANDELAARGROEP ===
Van groep         : [HUIDIGE GROEP / BEHANDELAAR]
Naar groep        : [DOELGROEP]
Object / CI       : [ASSET-ID OF SYSTEEMNAAM]
Prioriteit / SLA  : [PRIORITEIT] | Streefdatum: [JJJJ-MM-DD UU:MM]

Samenvatting probleem:
[Korte feitelijke omschrijving en impact voor melder]

Al gecontroleerd door 1e lijn:
1. [Uitgevoerde check 1 en resultaat]
2. [Uitgevoerde check 2 en resultaat]
3. [Uitgevoerde check 3 en resultaat]

Gevraagde actie voor ontvangende groep:
[Concrete vraag of benodigde vervolgstap]
```

## Voorbeeld

```text output
=== INTERNE OVERDRACHT BEHANDELAARGROEP ===
Van groep         : Servicedesk 1e lijn / M. Janssen
Naar groep        : Systeembeheer 2e lijn
Object / CI       : SRV-FILE-02 / Gedeelde map Financien
Prioriteit / SLA  : Hoog (P2) | Streefdatum: 2026-12-06 15:30

Samenvatting probleem:
Drie medewerkers van Financien krijgen sinds 09:15 de melding 'Toegang geweigerd' op de map \\fileserver\financien\2026.

Al gecontroleerd door 1e lijn:
1. Groepslidmaatschap in Active Directory gecontroleerd: alle drie zitten nog in SG-FIN-RW.
2. Melder opnieuw laten aanmelden en netwerkverbinding getest: overige mappen op SRV-FILE-02 werken wel.
3. Gecontroleerd op lopende wijzigingen: geen bekende wijziging voor deze share gevonden.

Gevraagde actie voor ontvangende groep:
Graag NTFS-machtigingen en eventuele wijzigingen in ACL op \\fileserver\financien\2026 controleren en herstellen.
```

## Veelvoorkomende fouten

- **Meldingen oppakken op naam zonder ermee aan de slag te gaan**: collega's denken dat de melding in behandeling is, terwijl de SLA-klok doorloopt.
- **Zonder toelichting terugkaatsen naar de eerste lijn**: als een tweedelijns behandelaar een ticket zonder duidelijke vraag terugzet, verliest de melder onnodig veel tijd.
- **Op persoonlijke naam van een collega doorzetten zonder overleg**: als die collega die dag niet werkt of op locatie zit, mist het team de melding in de groepswachtrij.
- **Alleen makkelijke tickets kiezen**: dit verstoort de balans in het team en laat complexe meldingen onnodig escaleren.

## Controle achteraf

- Staat de melding op de juiste behandelaargroep en is het veld `Behandelaar` leeg bij overdracht naar een nieuwe groep?
- Bevat de interne notitie alle uitgevoerde controles, het objectnummer en een heldere vervolgvraag?
- Is de melder op de hoogte gesteld van de overdracht en de huidige status?
- Zijn jouw eigen openstaande meldingen met hoge prioriteit overgedragen voordat je dienst of verlof begint?
---
id: servicedesk-topdesk-wijziging-koppelen-aan-incidenten
title: Wijzigingen koppelen aan incidenten en meldingen in TOPdesk
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Werkwijze om TOPdesk-meldingen en wijzigingen aan elkaar te koppelen voor overzicht, juiste terugkoppeling en traceerbaarheid.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, wijzigingsbeheer, change management, koppelen, incident, melding, relatie, terugkoppeling, change, CAB, communicatie, servicedesk]
wp: [B1-K1-W1, B1-K2-W2, P2-K2-W2]
related: [topdesk-wijzigingsbeheer-aanvragen-activiteiten, topdesk-probleembeheer-bekende-fouten-koppelen, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door incidenten en wijzigingen in TOPdesk expliciet aan elkaar te koppelen blijft in een oogopslag duidelijk welke melding een wijziging nodig heeft en welke storingen juist door een wijziging zijn veroorzaakt. Dat voorkomt losse eindjes in de communicatie met gebruikers en levert betrouwbare stuurinformatie voor wijzigingsbeheer (CAB).

> [!VERIFIEER]
> Tabbladnamen (zoals `Koppelingen`, `Gekoppelde meldingen` of `Verzoeken`), statussen voor `Wachten op wijziging` en rechten om wijzigingen aan te maken verschillen per TOPdesk-inrichting. Controleer altijd welke koppelfuncties jouw rol ondersteunt.

## Twee situaties waarin je een melding aan een wijziging koppelt

In de servicedeskpraktijk komen twee hoofdrelaties voor tussen Meldingenbeheer en Wijzigingsbeheer:

1. **Incident leidt tot een wijziging**: de definitieve oplossing vraagt een gecontroleerde aanpassing, bijvoorbeeld een firewallregel, serverinstelling of uitbreiding van schijfruimte.
2. **Wijziging veroorzaakt incidenten**: na het uitrollen van een update of netwerkaanpassing komen er een of meer storingen binnen die aan dezelfde wijziging te herleiden zijn.

### Overzicht van koppelscenario's en acties

| Scenario | Relatierichting | Actie op de melding | Actie op de wijziging |
| :--- | :--- | :--- | :--- |
| Definitieve oplossing vereist aanpassing | Melding koppelen aan nieuwe of bestaande wijziging | Status op `Wachten op wijziging` (indien ingericht) en melder informeren over planning. | Melding toevoegen onder gekoppelde meldingen met impactomschrijving. |
| Meerdere gebruikers melden hetzelfde na een uitrol | Alle relevante meldingen koppelen aan de uitgevoerde wijziging | Meldingen bundelen of afzonderlijk koppelen zodat de omvang zichtbaar wordt. | Wijzigingscoordinator en behandelaar direct waarschuwen voor eventuele terugrol. |
| Tijdelijke workaround werkt, structurele fix volgt later | Melding oplossen met workaround en koppelen aan wijziging | Melding afsluiten na akkoord melder met verwijzing naar wijzigingsnummer. | Referentie naar het incident opnemen als onderbouwing voor de wijziging. |
| Wijziging is afgerond en getest | Gekoppelde open meldingen nalopen | Oplossing verifieren bij de melder en pas daarna melding afmelden. | Evaluatie bijwerken met resultaat en eventuele nazorg. |

## Stappenplan voor koppelen en afhandelen

1. Controleer eerst of er al een lopende wijziging bestaat voor hetzelfde systeem of dezelfde aanvraag om dubbele wijzigingen te voorkomen.
2. Maak vanuit de melding een nieuwe wijziging aan of koppel via het tabblad **Koppelingen** het bestaande wijzigingsnummer.
3. Vermeld in beide kaarten kort **waarom** ze zijn gekoppeld (oorzaak of vereiste oplossing).
4. Stem met de wijzigingscoordinator af of het incident open blijft staan tot uitvoering of met een goedgekeurde workaround wordt afgesloten.
5. Houd de melder tussentijds op de hoogte als de geplande uitvoeringsdatum van de wijziging verschuift.
6. Verifieer na uitvoering van de wijziging samen met de melder of de storing of wens echt is opgelost voordat je de melding definitief sluit.

***

### Praktijksjabloon voor koppelingsnotitie

```text safe
=== KOPPELING MELDING EN WIJZIGING ===
Meldingnummer     : [M-NUMMER]
Wijzigingsnummer  : [W-NUMMER]
Type relatie      : [Oplossing via wijziging / Incident door wijziging]
Status melding    : [Wachten op wijziging / Opgelost met workaround / In behandeling]
Geplande uitvoering: [JJJJ-MM-DD UU:MM of Nog in te plannen]

Toelichting:
[Korte uitleg waarom deze melding aan de wijziging is gekoppeld]

Communicatie naar melder:
[Wat is afgesproken met de melder en wanneer volgt de volgende update]
```

## Voorbeeld

```text output
=== KOPPELING MELDING EN WIJZIGING ===
Meldingnummer     : M2612 0249
Wijzigingsnummer  : W2612 0041
Type relatie      : Oplossing via wijziging
Status melding    : Wachten op wijziging
Geplande uitvoering: 2026-12-08 19:00 (onderhoudsvenster)

Toelichting:
Melding over uitlopende back-upjob op APP-SRV-04 wordt opgelost door schijfuitbreiding van 200 GB via standaardwijziging W2612 0041. Tijdelijk zijn oude logbestanden opgeschoond zodat de dienst overdag blijft draaien.

Communicatie naar melder:
Applicatiebeheerder telefonisch en via melding geinformeerd; na onderhoudsvenster op 2026-12-09 om 09:00 controle van de nachtelijke back-up en definitieve terugkoppeling.
```

## Veelvoorkomende fouten

- **Alleen een nummer in de tekst typen zonder echte koppeling**: tekstverwijzingen verschijnen niet in rapportages en activeren geen meldingsoverzicht op de wijzigingskaart.
- **Een incident direct afsluiten zodra de wijziging is aangevraagd**: zonder goedgekeurde workaround is het probleem voor de melder nog niet opgelost.
- **Incidenten veroorzaakt door een wijziging niet terugkoppelen**: hierdoor lijken wijzigingen in evaluaties foutloos verlopen terwijl ze wel verstoring gaven.
- **Vergeten de melder te informeren na afronding van de wijziging**: een technisch voltooide wijziging betekent nog niet dat de gebruiker de oplossing heeft bevestigd.

## Controle achteraf

- Is de relatie daadwerkelijk vastgelegd via het koppelingentabblad en niet alleen als losse tekst?
- Klopt de status van de melding met de gemaakte afspraak over workaround of wachttijd?
- Weet de melder wanneer de wijziging wordt uitgevoerd en wanneer de volgende terugkoppeling volgt?
- Zijn alle gekoppelde meldingen na afronding van de wijziging geverifieerd en netjes afgesloten?
---
id: servicedesk-topdesk-escalatie-naar-security-team-draaiboek
title: Draaiboek escalatie naar het securityteam vanuit TOPdesk
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Stappenplan voor de servicedesk om vermoedelijke beveiligingsincidenten veilig vast te leggen, direct in te dammen en te escaleren naar het securityteam via TOPdesk.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [TOPdesk, security, escalatie, SOC, CSIRT, beveiligingsincident, phishing, ransomware, datalek, draaiboek, triage, servicedesk]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-behandelaargroep-werkverdeling-afspraken, servicedesk-topdesk-wijziging-koppelen-aan-incidenten]
status: practice
errorcodes: []
source: TOPdesk-documentatie en ITIL-praktijkrichtlijnen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dit draaiboek helpt servicedeskmedewerkers om een vermoedelijk beveiligingsincident snel te herkennen, bewijsmateriaal niet per ongeluk te wissen en de melding gecontroleerd en vertrouwelijk via TOPdesk te escaleren naar het securityteam (SOC, CSIRT of Information Security Officer).

> [!VERIFIEER]
> De naam van de security-behandelaargroep, noodtelefoonnummers, afschermopties in TOPdesk (zoals afgeschermde meldingen of beperkte zichtbaarheid) en exacte inperkingsstappen verschillen per organisatie. Volg altijd het actuele lokale security-escalatieprotocol.

## Signalen die directe escalatie vereisen

Niet elke vreemde foutmelding is een security-incident, maar bij onderstaande signalen schakel je direct op volgens dit draaiboek:

| Signaal of melding | Urgentie | Directe eerste actie door servicedesk |
| :--- | :--- | :--- |
| Gebruiker klikte op phishinglink en vulde wachtwoord of MFA in | Kritiek / Hoog | Account en actieve sessies laten blokkeren volgens procedure; direct security bellen en ticket escaleren. |
| Versleutelde bestanden, losgeldscherm of verdachte malware-alert | Kritiek | Systeem direct van netwerk laten halen (kabel los / Wi-Fi uit), apparaat **niet** uitschakelen of herinstalleren zonder akkoord security. |
| Onbekende MFA-verzoeken of vreemde inloglocaties op gebruikersaccount | Hoog | Tijdstippen en IP- of meldingsdetails noteren; geen wachtwoord op afstand doorgeven; direct escaleren. |
| Verloren of gestolen laptop, telefoon of USB-stick met bedrijfsdata | Hoog | Serienummer/CI vastleggen, remote wipe of blokkade voorbereiden volgens beleid en melden bij security/privacyfunctionaris (mogelijk datalek). |
| Verdachte bijlage of e-mail doorgestuurd zonder klik | Middel | Originele e-mail als bijlage laten bewaren (headers behouden) en doorzetten naar security voor analyse. |

## Stappenplan bij escalatie vanuit TOPdesk

1. **Blijf rustig en vraag feitelijk uit**: stel de melder gerust zodat deze eerlijk vertelt wat er is aangeklikt, ingevuld of gedownload.
2. **Behoud sporen**: laat de gebruiker geen logs wissen, geen systeem terugzetten naar fabrieksinstellingen en geen verdachte bestanden hernoemen.
3. **Voer alleen goedgekeurde eerste inperking uit**: verbreek bij acute dreiging het netwerk of blokkeer het account conform de geldende werkinstructie.
4. **Registreer een afgeschermde melding in TOPdesk**: kies de juiste securitycategorie, hoogste passende prioriteit en beperk indien mogelijk de zichtbaarheid zodat gevoelige gegevens niet breed zichtbaar zijn.
5. **Escaleer dubbel bij hoge urgentie**: zet de melding toe aan de behandelaargroep `Security / SOC` **en** neem direct telefonisch contact op via het noodnummer zodat er geen wachttijd in de wachtrij ontstaat.
6. **Beperk gevoelige inhoud in de melding**: plak geen wachtwoorden, geen actieve phishinglinks (maak URL's onschadelijk met `[.]`) en geen onnodige persoonsgegevens in het vrije tekstveld.

***

### Praktijksjabloon voor security-escalatie in TOPdesk

```text safe
=== ESCALATIE BEVEILIGINGSINCIDENT ===
Meldingnummer     : [M-NUMMER]
Prioriteit        : [KRITIEK / HOOG / MIDDEL]
Type incident     : [Phishing / Malware / Accountmisbruik / Datalek / Anders]
Tijdstip ontdekking: [JJJJ-MM-DD UU:MM]
Betrokken gebruiker: [NAAM + AFDELING + TELEFOON]
Betrokken apparaat : [HOSTNAAM / ASSET-ID / IP INDIEN BEKEND]

Feitelijke gebeurtenis:
[Wat heeft de gebruiker gezien of gedaan, zonder aannames]

Reeds genomen inperkingsstappen:
- Netwerk ontkoppeld      : [Ja / Nee / N.v.t.]
- Account/sessies geblokt : [Ja / Nee / In afwachting van security]
- Bewijsmateriaal bewaard : [E-mailheaders / Screenshot / Logtijdstip]

Telefonisch aangemeld bij : [NAAM SECURITYMEDEWERKER + TIJDSTIP]
```

## Voorbeeld

```text output
=== ESCALATIE BEVEILIGINGSINCIDENT ===
Meldingnummer     : M2612 0312
Prioriteit        : KRITIEK (P1)
Type incident     : Phishing met inloggegevens
Tijdstip ontdekking: 2026-12-06 10:18
Betrokken gebruiker: L. Vermeer (Inkoop, tel. 06-12345678)
Betrokken apparaat : LAP-INK-042 (Asset CI-10842)

Feitelijke gebeurtenis:
Melder ontving om 10:12 een e-mail over een zogenaamd verlopen Microsoft 365-wachtwoord, klikte op de link naar login-controle[.]example en vulde wachtwoord plus een MFA-code in. Daarna sloot de pagina af.

Reeds genomen inperkingsstappen:
- Netwerk ontkoppeld      : Nee (geen teken van lokale malware, in overleg met SOC afgewacht)
- Account/sessies geblokt : Ja (account tijdelijk uitgeschakeld en actieve sessies ingetrokken om 10:21)
- Bewijsmateriaal bewaard : Originele e-mail behouden in mailbox; tijdstippen vastgelegd

Telefonisch aangemeld bij : K. Hendriks (SOC piketdienst) om 10:22
```

## Veelvoorkomende fouten

- **Alleen het ticket doorzetten zonder te bellen**: bij een actief beveiligingsincident telt elke minuut; wacht nooit tot iemand de wachtrij controleert.
- **De besmette laptop meteen opnieuw installeren**: daarmee vernietig je forensische sporen die het securityteam nodig heeft om te bepalen wat er is gelekt of verspreid.
- **Klikbare phishinglinks of wachtwoorden in TOPdesk plakken**: een collega kan per ongeluk klikken en wachtwoorden horen nooit in een ticketsysteem thuis.
- **De melder verwijtend aanspreken**: angst voor kritiek zorgt ervoor dat medewerkers toekomstige incidenten niet meer of te laat durven melden.

## Controle achteraf

- Is het ticket toegewezen aan de juiste security-behandelaargroep en bij hoge urgentie telefonisch bevestigd?
- Zijn gevoelige details afgeschermd en zijn verdachte URL's onschadelijk gemaakt?
- Zijn tijdstippen, gebruikersnaam, apparaatnaam (CI) en alle uitgevoerde inperkingsacties volledig vastgelegd?
- Is afgesproken wie de verdere communicatie richting de melder en het management verzorgt?
