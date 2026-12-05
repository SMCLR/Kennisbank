---
id: servicedesk-topdesk-major-incident-melding-ssp
title: Major incident melden en publiceren op de TOPdesk Selfserviceportal
category: servicedesk
subcategory: Incidentmanagement
description: Legt uit hoe je een major incident registreert in TOPdesk, koppelt aan deelmeldingen en proactief publiceert op de Selfserviceportal.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, Selfserviceportal, ITIL 4, ITSM]
tags: [topdesk, major incident, ssp, selfserviceportal, storing, storingsmelding, hoofdmelding, deelmelding, incidentmanagement, communicatie, outage, broadcast]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [itil-incident-probleem-wijziging, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-topdesk-wachtrij-triage-piekdrukte, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk Documentatie | https://docs.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure zodra een storing meerdere gebruikers, een volledige afdeling of een bedrijfskritische dienst raakt. Door direct een hoofdmelding (major incident) aan te maken en een storingsbericht op de Selfserviceportal (SSP) te publiceren, voorkom je onnodige telefoontjes en houd je alle getroffen melders centraal op de hoogte.

## Werkwijze hoofdmelding en SSP-publicatie

Werk bij een brede verstoring in vaste stappen zodat registratie, escalatie en communicatie gelijk oplopen.

| Fase | Actie in TOPdesk | Verantwoordelijke | Doel |
| --- | --- | --- | --- |
| 1. Herkennen | Controleer of drie of meer melders hetzelfde symptoom ervaren | Eerstelijns medewerker | Voorkomen dat losse incidenten apart worden opgepakt |
| 2. Hoofdmelding | Maak een melding aan met prioriteit P1 en markeer als Grote melding | Eerstelijn of Major Incident Manager | Eenduidig dossier voor de centrale oorzaak |
| 3. SSP-publicatie | Schakel zichtbaarheid op de SSP in met een helder storingsbericht | Eerstelijn na akkoord coördinator | Proactief informeren en beldruk verlagen |
| 4. Koppelen | Koppel binnenkomende meldingen als deelmelding aan de hoofdmelding | Servicedeskteam | Centrale voortgang en automatische afmelding |
| 5. Updates | Plaats op vaste tijdstippen een voortgangsupdate op de SSP | Major Incident Manager | Verwachtingen managen tijdens herstel |
| 6. Afsluiten | Bevestig herstel, sluit hoofdmelding en koppel een probleemmelding | Tweede lijn en servicedesk | Collectieve afmelding en structurele oorzaakanalyse |

> [!VERIFIEER] De exacte benaming van velden zoals `Grote melding`, `Toon op Selfserviceportal` en de rechten om storingsberichten direct te publiceren verschillen per TOPdesk-inrichting en licentievorm.

## Sjabloon storingsbericht voor de Selfserviceportal

Gebruik begrijpelijke taal zonder intern vakjargon en vermeld altijd impact, eventuele workaround en het tijdstip van de volgende update.

```text safe
Titel SSP-bericht: Storing e-mailverkeer en agenda (Outlook en webmail)

Status: In onderzoek (Prioriteit P1)
Starttijd: 02-12-2026 om 08:45 uur
Getroffen diensten: Outlook op werkplek en mobiele e-mail

Wat merk je?
E-mails blijven hangen in Postvak UIT en nieuwe berichten komen vertraagd binnen.

Tijdelijke oplossing (workaround):
Geen workaround beschikbaar. Voor spoedvragen kun je collega's bereiken via Teams of telefoon.

Wat doen wij?
Onze systeembeheerders onderzoeken de storing op de mailomgeving met hoogste prioriteit.

Volgende update:
Uiterlijk vandaag om 09:30 uur via de Selfserviceportal.
Je hoeft geen aparte melding aan te maken voor deze storing.
```

## Voorbeeld

Hieronder staat de samenvatting van een hoofdmelding in TOPdesk nadat de storing is gemeld, op de SSP is gepubliceerd en aan deelmeldingen is gekoppeld.

```text output
[TOPdesk - Hoofdmelding M2612-0042]
Type melding       : Grote melding (Major Incident)
Object / Dienst    : SRV-MAIL-01.contoso.local (10.20.10.15) - Exchange / E-mail
Prioriteit         : P1 (Impact: Organisatiebreed | Urgentie: Hoog)
Behandelaarsgroep  : 2e lijn - Systeembeheer
SSP-publicatie     : Actief (zichtbaar op startpagina SSP sinds 08:52)
Gekoppelde melding : 18 deelmeldingen (M2612-0043 t/m M2612-0060)

[Voortgangslog]
08:48 - Eerstelijn: 4 meldingen binnen over uitgaande mail, hoofdmelding aangemaakt.
08:52 - Coordinator: SSP-bericht gepubliceerd met volgende update om 09:30.
09:24 - 2e lijn: Mailqueue op SRV-MAIL-01 herstart, wachtrij loopt leeg.
09:40 - Eerstelijn: Steekproef bij 3 melders geslaagd, herstelbericht geplaatst op SSP.
09:45 - Coordinator: Hoofdmelding afgemeld; 18 deelmeldingen automatisch bijgewerkt.
```

## Veelvoorkomende fouten

- Te lang wachten met publiceren op de SSP waardoor de telefoonlijn onnodig overbelast raakt.
- Technische servernamen, IP-adressen of interne foutcodes in het openbare SSP-bericht zetten.
- Vergeten om een tijdstip voor de volgende update te noemen, waardoor gebruikers toch gaan bellen.
- Deelmeldingen los afhandelen zonder koppeling, waardoor getroffen melders geen afsluitbericht krijgen.

## Controle achteraf

Controleer na het oplossen van de storing alle onderstaande punten voordat je het major incident definitief sluit:

```text safe
1. Open de Selfserviceportal als standaard gebruiker en controleer of de storingsbanner is verwijderd of op Opgelost staat.
2. Controleer in TOPdesk of alle gekoppelde deelmeldingen de status Afgemeld hebben gekregen.
3. Bevestig bij minimaal twee melders dat de dienst op contoso.local weer naar behoren werkt.
4. Leg een gekoppelde probleemmelding aan voor de definitieve root cause analysis (RCA).
```
---
id: servicedesk-topdesk-klanttevredenheid-kto-opvolgen
title: Klanttevredenheidsonderzoek (KTO) analyseren en opvolgen in TOPdesk
category: servicedesk
subcategory: Kwaliteitsbewaking
description: Beschrijft hoe je resultaten uit het klanttevredenheidsonderzoek in TOPdesk beoordeelt, negatieve feedback opvolgt en verbeteracties vastlegt.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, KTO, CSAT, ITSM]
tags: [topdesk, kto, klanttevredenheid, csat, feedback, enquete, servicedesk, kwaliteit, opvolging, evaluatie, verbeteractie, survey]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [sla-kpi-afspraken, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-standaardteksten-beheren-actualiseren, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Documentatie | https://docs.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure om feedback uit het klanttevredenheidsonderzoek (KTO) na het afmelden van TOPdesk-tickets gestructureerd op te volgen. Snelle en professionele opvolging van onvoldoendes herstelt het vertrouwen van de melder en levert concrete verbeterpunten op voor de servicedesk.

## Beoordelingscriteria en opvolging per score

Niet elke beoordeling vraagt dezelfde actie. Hanteer onderstaande richtlijn op basis van een 5-puntsschaal.

| Score (1 t/m 5) | Beoordeling | Reactietermijn | Actie in TOPdesk | Eigenaar |
| --- | --- | --- | --- | --- |
| 1 of 2 | Onvoldoende | Binnen 1 werkdag | Melder persoonlijk bellen, oorzaak achterhalen en verbeteractie loggen | Servicedeskcoördinator of behandelaar |
| 3 | Matig met toelichting | Binnen 3 werkdagen | Toelichting lezen; bij onopgelost punt ticket heropenen of toelichten | Behandelaar |
| 4 of 5 | Goed tot uitstekend | Wekelijks overzicht | Positieve feedback delen in teamoverleg; eventuele tips noteren | Teamlead servicedesk |
| Geen reactie | Niet ingevuld | Geen directe actie | Alleen responspercentage maandelijks monitoren in rapportage | Servicedeskcoördinator |

> [!VERIFIEER] De gebruikte beoordelingsschaal (bijvoorbeeld 1 tot 5 sterren, smileys of 1 tot 10), automatische uitnodigingsfrequentie en het KTO-dashboard verschillen per TOPdesk-inrichting en eventuele koppeling met een externe enquêtetool.

## Gespreks- en terugbelscript bij onvoldoende score

Bel de melder bij een 1 of 2 bij voorkeur op in plaats van direct te mailen. Blijf luisterend en vermijd een verdedigende houding.

```text safe
1. Opening:
   "Goedemorgen [Naam melder], ik bel naar aanleiding van uw beoordeling op melding [Ticketnummer].
    Dank dat u de moeite nam om feedback te geven. Heeft u twee minuten om dit kort te bespreken?"

2. Luisteren en doorvragen:
   - "Wat ging er volgens u niet goed in de afhandeling of communicatie?"
   - "Werkt [dienst/applicatie] op dit moment wel weer volledig naar wens?"

3. Samenvatten en actie afspreken:
   - Herhaal de kern van de feedback in eigen woorden.
   - Bied oprechte excuses aan voor de opgelopen vertraging of onduidelijkheid.
   - Spreek een concrete vervolgstap af (ticket heropenen, instructie sturen of intern proces aanpassen).

4. Vastleggen in TOPdesk:
   - Noteer datum, gesproken persoon, kern van de feedback en afgesproken actie in het KTO-opvolgveld.
```

## Voorbeeld

Hieronder staat een uitgewerkte KTO-opvolging van een melding waarbij de melder een onvoldoende gaf vanwege gebrek aan tussentijdse updates.

```text output
[TOPdesk - KTO-opvolging M2612-0184]
Melder             : p.bakker@contoso.local (Afdeling Financiën)
Onderwerp melding  : Printer op verdieping 2 reageert niet (SRV-PRINT-02 / 10.20.10.22)
Behandelaar        : L. de Vries (1e lijn)
KTO-score          : 2 / 5 (Onvoldoende)
Opmerking melder   : "Ticket duurde drie dagen zonder bericht. Pas na zelf bellen opgelost."

[Opvolgnotitie - 02-12-2026 10:15]
Actie              : Melder telefonisch gesproken door servicedeskcoördinator.
Bevinding          : Oplossing zelf werkte goed, maar status stond op 'In behandeling 2e lijn'
                     zonder dat de melder een tussenupdate ontving.
Afspraak melder    : Excuses aangeboden; printen naar SRV-PRINT-02 werkt nu stabiel.
Interne actie      : Afspraak in teamoverleg: bij overdracht naar 2e lijn altijd een
                     verwachte terugkoppeltijd in de melderreactie zetten.
Status opvolging   : Afgerond
```

## Veelvoorkomende fouten

- In de verdediging schieten tijdens het terugbelgesprek of de schuld afschuiven op de tweedelijn.
- Een lage KTO-score negeren zodra het technische probleem inmiddels wel is opgelost.
- Geen interne verbeteractie koppelen aan terugkerende klachten over doorlooptijd of communicatie.
- Alleen focussen op negatieve scores en positieve feedback niet delen met het team.

## Controle achteraf

Verifieer aan het einde van elke week in het KTO-overzicht of alle opvolgingen zijn afgerond:

```text safe
1. Filter in TOPdesk Rapportages op KTO-scores 1 en 2 van de afgelopen 7 dagen.
2. Controleer of bij iedere onvoldoende een opvolgdatum, gespreksnotitie en eigenaar zijn ingevuld.
3. Controleer of tickets waarbij het probleem nog speelde daadwerkelijk zijn heropend.
4. Agendeer structurele trends (bijvoorbeeld meer dan 3 klachten over hetzelfde onderwerp) voor het weekoverleg.
```
---
id: servicedesk-topdesk-wachtrij-triage-piekdrukte
title: Wachtrijbeheer en triage bij piekdrukte in TOPdesk
category: servicedesk
subcategory: Wachtrijbeheer
description: Geeft een praktisch stappenplan voor het triageren, prioriteren en verdelen van TOPdesk-meldingen tijdens piekbelasting op de servicedesk.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, ITIL 4, SLA, Prioriteitsmatrix]
tags: [topdesk, triage, wachtrij, queue, piekdrukte, prioriteit, impact, urgentie, sla, werkverdeling, eerstelijn, incidentmanagement]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-major-incident-melding-ssp, sla-kpi-afspraken]
status: practice
errorcodes: []
source: ITIL 4 Foundation | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze triageprocedure tijdens piekdrukte, zoals na een groot onderhoudsweekend, bij een uitrol van nieuwe software of na een netwerkstoring. Door meldingen snel te sorteren op impact, urgentie en SLA-risico voorkom je dat kritieke incidenten onderaan de wachtrij blijven liggen.

## Prioriteitsmatrix en triagevolgorde

Wijs tijdens piekdrukte één collega aan als triage-coördinator (dispatcher) die continu nieuwe meldingen beoordeelt en verdeelt, terwijl de rest van het team tickets oplost.

| Prioriteit | Impact en urgentie | Richtlijn eerste reactie | Triage-actie bij piekdrukte |
| --- | --- | --- | --- |
| P1 (Kritiek) | Organisatiebreed, werk ligt volledig stil | Binnen 15 minuten | Direct escaleren, major incident overwegen en SSP-bericht plaatsen |
| P2 (Hoog) | Afdeling of kritieke gebruiker geblokkeerd | Binnen 30 minuten | Direct toewijzen aan beschikbare behandelaar zonder wachttijd |
| P3 (Normaal) | Enkele gebruiker gehinderd, workaround mogelijk | Binnen 4 uur | Bundelen per onderwerp en in volgorde van SLA-streefdatum oppakken |
| P4 (Laag) | Standaardaanvraag of kleine vraag zonder spoed | Binnen 1 tot 2 werkdagen | Parkeren voor rustiger moment na bevestiging van ontvangst |

> [!VERIFIEER] De exacte reactie- en oplostijden per prioriteit en de berekening van streefdata worden bepaald door de SLA-afspraken en servicevensters binnen jouw TOPdesk-omgeving.

## Filterweergave en batch-triage in TOPdesk

Gebruik een vaste selectie in TOPdesk Meldingenbeheer zodat je in één oogopslag de meest kritieke en bijna verlopende tickets ziet.

```text safe
[Aanbevolen TOPdesk-selectie: Piekdrukte Triage]
Filtercriteria:
- Status              : Niet gelijk aan 'Afgemeld' en niet 'Gesloten'
- Behandelaar         : Leeg (nog niet toegewezen) OF behandelaarsgroep = '1e lijn Servicedesk'
- Sortering 1         : Prioriteit oplopend (P1 eerst)
- Sortering 2         : Streefdatum oplopend (oudste SLA eerst)

Triage-stappen per melding (maximaal 2 minuten per ticket):
1. Controleer op duplicaten van een lopende storing -> koppel aan hoofdmelding.
2. Controleer of categorie, subcategorie en prioriteit kloppen met de werkelijke impact.
3. Los directe quick-wins (zoals wachtwoordreset) meteen op of wijs gericht toe aan een behandelaar.
4. Zet duidelijke tweedelijnsincidenten compleet met foutmelding en assetnaam door naar de juiste groep.
```

## Voorbeeld

Hieronder staat een momentopname van de wachtrij tijdens piekdrukte na een patchronde op maandagochtend, inclusief de gekozen triagebeslissing per ticket.

```text output
[TOPdesk - Wachtrijoverzicht 02-12-2026 09:05 | 1e lijn Servicedesk]
Ticket      Prio  Streefdatum  Melder / Object                  Triagebeslissing
M2612-0201  P1    09:20        DC-01.contoso.local (10.20.10.5) Direct geëscaleerd naar 2e lijn Infra
M2612-0202  P2    09:35        Team Verkoop - CRM start niet    Toegewezen aan M. Jansen (1e lijn)
M2612-0203  P3    13:05        j.pieters - Outlook wachtwoord   Quick-win: direct opgelost in triage
M2612-0204  P3    13:10        k.smit - Aanmelden domein faalt  Gekoppeld aan hoofdmelding M2612-0201
M2612-0205  P4    04-12 09:00  r.boer - Extra monitor aanvraag  In wachtrij Standaardaanvragen geplaatst

[Resultaat na 15 minuten triage]
Onverdeelde P1/P2-tickets : 0
Gekoppelde duplicaten     : 6
Gemiddelde wachttijd lijn : gedaald van 11 min naar 4 min
```

## Veelvoorkomende fouten

- Alle meldingen strikt op volgorde van binnenkomst (FIFO) oppakken waardoor een P1-storing te laat wordt gezien.
- Meldingen zonder volledige informatie direct doorzetten naar de tweedelijn, waardoor tickets weer terugkomen.
- Geen aparte triage-rol aanwijzen, zodat meerdere collega's tegelijk hetzelfde nieuwe ticket openen.
- Standaardaanvragen (P4) voorrang geven omdat ze makkelijk zijn, terwijl SLA-deadlines van incidenten verlopen.

## Controle achteraf

Controleer aan het einde van het piekmoment of de wachtrij weer beheersbaar en actueel is:

```text safe
1. Verifieer in TOPdesk dat er geen onverdeelde P1- of P2-meldingen meer in de algemene wachtrij staan.
2. Controleer alle meldingen waarvan de streefdatum binnen 2 uur verloopt en wijs een eigenaar toe.
3. Kijk of de status 'Wacht op melder' correct is ingesteld bij tickets waar extra informatie is opgevraagd.
4. Evalueer kort met het team welke oorzaak de piek veroorzaakte en of een kennisartikel nodig is.
```
---
id: servicedesk-topdesk-standaardteksten-beheren-actualiseren
title: Standaardteksten en e-mailsjablonen beheren en actualiseren in TOPdesk
category: servicedesk
subcategory: Kennisbeheer
description: Legt uit hoe je standaardteksten in TOPdesk opzet, periodiek controleert en aanpast zodat communicatie naar melders consistent en actueel blijft.
kind: template
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, Standaardteksten, Kennisbeheer, ITSM]
tags: [topdesk, standaardteksten, sjablonen, templates, macros, communicatie, melder, kennisbeheer, actualiseren, stijlrichtlijn, servicedesk, tekstblokken]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [kennisartikel-schrijven-kb, servicedesk-topdesk-klanttevredenheid-kto-opvolgen, oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: TOPdesk Documentatie | https://docs.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze richtlijn om standaardteksten in TOPdesk gestructureerd te schrijven, te ordenen en periodiek te vernieuwen. Goede standaardteksten besparen tijd tijdens drukte, voorkomen spelfouten en zorgen ervoor dat iedere melder dezelfde duidelijke toon en informatie krijgt.

## Categorieën en onderhoudscyclus van standaardteksten

Orden standaardteksten met een eenduidige naamgeving op procesfase zodat medewerkers de juiste tekst binnen enkele seconden vinden.

| Naamgevingsprefix | Toepassing | Controlemoment | Eigenaar |
| --- | --- | --- | --- |
| `01-Vraag_` | Aanvullende informatie of foutmelding opvragen bij melder | Elk kwartaal | Kennisbeheerder servicedesk |
| `02-Update_` | Tussentijdse statusupdate bij escalatie of wachttijd | Elk kwartaal | Servicedeskcoördinator |
| `03-Instructie_` | Korte zelfhulpstappen (zoals wachtwoord, VPN of printer) | Na elke systeemwijziging | 1e en 2e lijn samen |
| `04-Afmelding_` | Bevestiging van oplossing en uitleg over heropenen | Halfjaarlijks | Teamlead servicedesk |

> [!VERIFIEER] Het aanmaken en wijzigen van gedeelde standaardteksten voor alle behandelaars vereist in TOPdesk meestal functioneel beheerrechten; persoonlijke tekstblokken zijn vaak wel per behandelaar instelbaar.

## Opbouw van een heldere standaardtekst

Gebruik duidelijke invulvelden tussen blokhaken zodat de behandelaar direct ziet welke gegevens persoonlijk moeten worden aangepast voor verzending.

```text safe
Naam standaardtekst: 03-Instructie_VPN-verbinding-herstellen
Categorie          : Netwerk / VPN
Laatst gecontroleerd: 02-12-2026 (Eigenaar: Servicedesk)

--- Sjablooninhoud ---
Beste [Naam melder],

Bedankt voor uw melding [Ticketnummer] over de VPN-verbinding.
Met onderstaande stappen kunt u de verbinding op uw werkplek direct opnieuw instellen:

1. Sluit de VPN-client volledig af via het systeemvak rechtsonder.
2. Controleer of uw reguliere internetverbinding werkt door een website te openen.
3. Start de VPN-client opnieuw en kies het profiel [Profielnaam].
4. Meld u aan met uw organisatie-account en bevestig de MFA-melding op uw telefoon.

Lukt het hierna nog niet om verbinding te maken? Reageer dan op dit bericht met een
schermafbeelding van de foutmelding en het tijdstip waarop u het heeft geprobeerd.

Met vriendelijke groet,
[Naam behandelaar]
IT Servicedesk
```

## Voorbeeld

Hieronder staat het resultaat van een geactualiseerde standaardtekst nadat een behandelaar de invulvelden heeft ingevuld voor een melder.

```text output
[TOPdesk - Uitgaande reactie op melding M2612-0240]
Gekozen sjabloon   : 03-Instructie_VPN-verbinding-herstellen (versie 2026-12)
Ontvanger          : s.hendriks@contoso.local
Onderwerp          : Re: [M2612-0240] VPN maakt geen verbinding thuis

Beste Sanne,

Bedankt voor uw melding M2612-0240 over de VPN-verbinding.
Met onderstaande stappen kunt u de verbinding op uw werkplek direct opnieuw instellen:

1. Sluit de VPN-client volledig af via het systeemvak rechtsonder.
2. Controleer of uw reguliere internetverbinding werkt door een website te openen.
3. Start de VPN-client opnieuw en kies het profiel Contoso-VPN (vpn.contoso.local / 10.20.10.5).
4. Meld u aan met uw organisatie-account en bevestig de MFA-melding op uw telefoon.

Lukt het hierna nog niet om verbinding te maken? Reageer dan op dit bericht met een
schermafbeelding van de foutmelding en het tijdstip waarop u het heeft geprobeerd.

Met vriendelijke groet,
Robin Vermeer
IT Servicedesk
```

## Veelvoorkomende fouten

- Een standaardtekst verzenden zonder de invulvelden zoals `[Naam melder]` of `[Ticketnummer]` aan te passen.
- Verouderde links, oude applicatienamen of niet meer bestaande telefoonnummers in sjablonen laten staan.
- Meerdere bijna identieke standaardteksten naast elkaar bewaren waardoor medewerkers de verkeerde kiezen.
- Te onpersoonlijk of robotachtig taalgebruik hanteren zonder in te gaan op de specifieke vraag van de melder.

## Controle achteraf

Voer bij elke kwartaalcontrole of na een wijziging aan een sjabloon de volgende verificatie uit:

```text safe
1. Open het overzicht Standaardteksten in TOPdesk en sorteer op wijzigingsdatum (oudste eerst).
2. Controleer of alle links, namen van systemen en contactgegevens nog kloppen met de huidige omgeving.
3. Test een aangepaste standaardtekst in een proefmelding om te controleren of opmaak en witregels netjes ogen.
4. Archiveer of verwijder dubbele en overbodige standaardteksten na akkoord van de servicedeskcoördinator.
```
---
id: servicedesk-topdesk-privacy-avg-ticketregistratie
title: Privacy en AVG-richtlijnen toepassen bij ticketregistratie in TOPdesk
category: servicedesk
subcategory: Privacy en Compliance
description: Toont welke persoonsgegevens en vertrouwelijke informatie je wel en niet mag vastleggen in TOPdesk-tickets volgens de AVG.
kind: reference
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, AVG, GDPR, Informatiebeveiliging]
tags: [topdesk, avg, gdpr, privacy, persoonsgegevens, dataminimalisatie, ticketregistratie, bijlagen, datalek, compliance, beveiliging, servicedesk]
wp: [B1-K1-W3, B1-K2-W1, P2-K1-W3]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-topdesk-standaardteksten-beheren-actualiseren, kennisartikel-schrijven-kb]
status: official
errorcodes: []
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze referentie bij het registreren, bijwerken en escaleren van meldingen in TOPdesk zodat je voldoet aan de Algemene Verordening Gegevensbescherming (AVG). Het uitgangspunt is dataminimalisatie: leg alleen de gegevens vast die strikt noodzakelijk zijn om het IT-incident of de aanvraag op te lossen.

## Wel en niet vastleggen volgens dataminimalisatie

Raadpleeg onderstaande tabel wanneer je twijfelt of een gegeven of bijlage in een TOPdesk-ticket thuishoort.

| Gegevenstype | Toegestaan in ticket | Veilig alternatief | AVG-principe |
| --- | --- | --- | --- |
| Zakelijke naam, e-mail en werkpleknummer | Ja, via het standaard melder- en objectveld | Geen alternatief nodig | Doelbinding |
| Wachtwoorden, pincodes of MFA-herstelcodes | Nee, nooit vastleggen in tekst of bijlage | Reset via beveiligd kanaal en laat gebruiker zelf wijzigen | Vertrouwelijkheid en integriteit |
| BSN, kopie ID-bewijs of medische gegevens | Nee, streng verboden in servicedesktickets | Verwijs naar HR of geautoriseerd portaal; verwijder direct bij ontvangst | Bijzondere persoonsgegevens |
| Screenshots met klant- of patiëntgegevens | Nee, niet onbewerkt uploaden | Maak gevoelige kolommen onleesbaar of beschrijf alleen de foutcode | Dataminimalisatie |
| Privételefoonnummer voor eenmalig terugbellen | Alleen tijdelijk als strikt nodig | Verwijder nummer uit notitie direct na afronding van het gesprek | Opslagbeperking |

> [!VERIFIEER] De exacte bewaartermijnen voor meldingen, bijlagen en logbestanden alsmede de interne meldprocedure voor een mogelijk datalek liggen vast in het privacybeleid van jouw organisatie.

## Controle- en opschoonprotocol bij gevoelige gegevens

Soms stuurt een melder ongevraagd gevoelige persoonsgegevens mee via e-mail of een screenshot. Handel dan direct volgens deze stappen:

```text safe
1. Beoordeel de binnengekomen tekst en alle bijlagen voordat je het ticket doorzet naar een andere groep.
2. Bevat de melding een wachtwoord, BSN, kopie ID of gevoelige klantlijst?
   - Verwijder de bijlage direct uit het tabblad Documenten in TOPdesk.
   - Bewerk of laat de betreffende actie-invoer opschonen door een TOPdesk-beheerder.
   - Vervang de inhoud door een neutrale notitie: "[Gevoelige bijlage verwijderd conform AVG]".
3. Is er een wachtwoord in platte tekst gedeeld?
   - Forceer direct een wachtwoordreset voor het betrokken account.
4. Zijn de gegevens zichtbaar geweest voor onbevoegden of buiten de organisatie verzonden?
   - Meld het voorval onmiddellijk als mogelijk datalek bij de Functionaris Gegevensbescherming (FG) of CISO.
```

## Voorbeeld

Hieronder staat het verschil tussen een niet-toegestane ticketnotitie en een AVG-conforme registratie voor een inlogprobleem.

```text output
[FOUT - Niet AVG-conform]
Melder j.jansen@contoso.local (BSN 123456789, ziek gemeld sinds maandag) kan niet
inloggen op WS-042 (10.20.10.42). Tijdelijk wachtwoord is Welkom2026! en screenshot
met patiëntenlijst uit applicatie is toegevoegd als bijlage.

[GOED - AVG-conform in TOPdesk M2612-0311]
Melder             : j.jansen@contoso.local
Object             : WS-042 (10.20.10.42)
Omschrijving       : Melder krijgt foutmelding bij aanmelden op Windows-werkplek.
Actie behandelaar  : Identiteit geverifieerd via zakelijk telefoonnummer. Wachtwoord gereset
                     met optie 'Wachtwoord wijzigen bij volgende aanmelding'.
                     Oorspronkelijke bijlage met klantgegevens verwijderd conform AVG;
                     alleen relevante foutcode vastgelegd voor 2e lijn.
```

## Veelvoorkomende fouten

- Volledige schermafbeeldingen van HR-, CRM- of zorgapplicaties toevoegen zonder gevoelige velden te blurren.
- Tijdelijke wachtwoorden in het actieveld of in de afmeldmail naar de melder noteren.
- Persoonlijke omstandigheden zoals ziekte, verzuim of arbeidsconflicten in de ticketomschrijving opnemen.
- Vergeten dat e-mailbijlagen automatisch onder het tabblad Documenten in TOPdesk worden opgeslagen.

## Controle achteraf

Controleer vóór het escaleren of afmelden van een ticket altijd onderstaande punten:

```text safe
1. Lees het verzoek- en actieveld na op wachtwoorden, privénummers, BSN of onnodige persoonsgegevens.
2. Open het tabblad Documenten en controleer of elke bijlage vrij is van niet-relevante persoonsgegevens.
3. Controleer of het ticket alleen zichtbaar is voor de juiste behandelaarsgroep bij vertrouwelijke aanvragen.
4. Meld eventuele opschoonacties of vermoedelijke datalekken direct volgens de interne securityprocedure.
```
