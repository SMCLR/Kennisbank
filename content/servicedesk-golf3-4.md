---
id: servicedesk-topdesk-snelkoppelingen-sjablonen-sneller-werken
title: TOPdesk snelkoppelingen en standaardsjablonen gebruiken
category: servicedesk
subcategory: TOPdesk & ITSM
description: Standaardsjablonen, tekstblokken en sneltoetsen in TOPdesk inzetten om eerstelijnsmeldingen sneller en consistenter af te handelen.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, ITSM, Servicedesk, Sjablonen]
tags: [topdesk, snelkoppelingen, sjablonen, tekstblokken, standaardmeldingen, sneltoetsen, servicedesk, eerstelijn, efficientie, templates, shortcuts, itsm]
wp: [B1-K2-W1, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-email-import-meldingen-opschonen, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Documentatie | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een drukke eerstelijns servicedesk komen veel meldingen steeds terug, zoals wachtwoordresets, printerstoringen en toegangsverzoeken. Met standaardsjablonen, tekstblokken en sneltoetsen in TOPdesk registreer je meldingen sneller, voorkom je typefouten en leg je elke melding op dezelfde uniforme manier vast.

## Hulpmiddelen voor sneller werken in TOPdesk

| Hulpmiddel | Wat automatiseert het | Beste toepassing | Voordeel |
| --- | --- | --- | --- |
| Standaardmelding (sjabloon) | Vult categorie, subcategorie, prioriteit, behandelaarsgroep en standaardoplossing vooraf in | Terugkerende verstoringen en standaardaanvragen | Consistente rapportages en minder klikwerk |
| Tekstblok (standaardtekst) | Plaatst vooraf opgestelde vragen of afsluitteksten in het actieveld | E-mailreacties en terugkerende uitvraag | Snellere, foutloze en klantvriendelijke communicatie |
| Persoonlijk overzicht / filter | Toont direct openstaande eigen meldingen of verlopende SLA-tijden | Dagstart en wachtrijbewaking | Geen tijdverlies met handmatig zoeken |
| Browser-snelkoppelingen en sneltoetsen | Opent direct een nieuwe melding of zoekt sneller op kenmerk | Telefonische intake onder tijdsdruk | Direct registreren tijdens het gesprek |

> [!VERIFIEER] Exacte sneltoetsen en de benaming van tekstblokken (zoals Standaardteksten of Snelle reacties) verschillen per TOPdesk-versie, browserinstelling en rechtenprofiel.

## Standaardmelding en tekstblok inrichten

Werk bij een terugkerend incident altijd vanuit een sjabloon en pas alleen de klantspecifieke velden aan. Houd sjablonen kort en werk met duidelijke invulplekken in blokhaken.

```text safe
Standaardmelding: SM-014 - Wachtwoordreset Active Directory
Categorie       : Account & Toegang
Subcategorie    : Wachtwoord vergeten / geblokkeerd
Soort melding   : Vraag / Verzoek
Impact          : Persoon
Urgentie        : Normaal
Behandelaarsgrp : Servicedesk 1e lijn
Status na actie : Afgemeld (na verificatie gebruiker)
```

Gebruik daarnaast herbruikbare tekstblokken voor het actieveld en de e-mail aan de melder.

```text safe
Tekstblokcode: TB-PW-RESET
Onderwerp    : Wachtwoord gereset voor uw werkaccount

Beste [Voornaam],

Na identiteitscontrole is uw account [Gebruikersnaam] ontgrendeld en voorzien van een tijdelijk wachtwoord.
Bij de eerstvolgende aanmelding op [Werkstation] kiest u direct een nieuw wachtwoord van minimaal 12 tekens.

Lukt het aanmelden daarna nog niet, neem dan telefonisch contact op met de servicedesk onder vermelding van [Meldingsnummer].

Met vriendelijke groet,
Servicedesk IT
```

## Voorbeeld

Een medewerker belt vanaf werkstation `WKS-042.contoso.local` omdat het domeinaccount is vergrendeld na te veel foute inlogpogingen. De behandelaar start standaardmelding `SM-014`, verifieert de identiteit en voegt tekstblok `TB-PW-RESET` in.

```text output
Meldingsnummer : M2612-0102
Sjabloon       : SM-014 - Wachtwoordreset Active Directory
Melder         : j.jansen@contoso.local (Jan Jansen)
Object         : WKS-042 (10.20.10.42)
Domeincontrole : SRV-01.contoso.local
Actie          : Identiteit geverifieerd via personeelsnummer. Account j.jansen ontgrendeld
                 en tijdelijk wachtwoord ingesteld. Tekstblok TB-PW-RESET verzonden.
Verwerkingstijd: 00:02:15 (SLA-doel: 04:00:00)
Status         : Afgemeld
```

## Veelvoorkomende fouten

- **Invulplekken laten staan**: Tekstblokken versturen waarin `[Voornaam]` of `[Werkstation]` nog niet is vervangen komt onpersoonlijk en slordig over.
- **Verkeerd sjabloon hergebruiken**: Een incident registreren met een aanvraagsjabloon verstoort SLA-tijden en rapportages.
- **Te veel bijna identieke sjablonen aanmaken**: Een lijst van tientallen sjablonen maakt het zoeken trager in plaats van sneller; beheer sjablonen centraal.
- **Standaardtekst zonder context plakken**: Neem altijd de specifieke foutmelding, het apparaatnummer of de uitgevoerde controle op in het actieveld.

## Controle achteraf

Controleer na het toepassen van een sjabloon en tekstblok altijd deze punten voordat je op opslaan of afmelden klikt:

1. Kloppen melder, gekoppeld object en categorie nog met de daadwerkelijke vraag?
2. Zijn alle invulplekken in blokhaken volledig ingevuld of verwijderd?
3. Is de juiste status gekozen zodat de SLA-teller correct stopt of doorloopt?

---
id: servicedesk-topdesk-email-import-meldingen-opschonen
title: TOPdesk e-mailimport en ingekomen meldingen opschonen
category: servicedesk
subcategory: TOPdesk & ITSM
description: Automatisch geïmporteerde e-mailmeldingen in TOPdesk beoordelen, opschonen, samenvoegen en correct routeren naar de juiste behandelaarsgroep.
kind: procedure
platform: TOPdesk SaaS / Microsoft 365
difficulty: gemiddeld
tech: [TOPdesk, E-mailimport, Exchange Online, ITSM]
tags: [topdesk, email-import, mailimport, meldingen-opschonen, ontdubbelen, spam, auto-reply, triage, servicedesk, inbox, email-parsing, itsm]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-topdesk-snelkoppelingen-sjablonen-sneller-werken, email-outlook-problemen-diagnosepad, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk Documentatie | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Via e-mailimport komen meldingen automatisch binnen in TOPdesk, maar deze stroom bevat vaak ruis zoals afwezigheidsmeldingen, nieuwsbrieven, automatische alerts en dubbele tickets. Door ingekomen e-mailmeldingen gestructureerd op te schonen blijft de wachtrij overzichtelijk en blijven SLA-cijfers betrouwbaar.

## Typische vervuiling bij e-mailimport

| Type binnenkomende e-mail | Herkenning in TOPdesk | Directe actie op de melding | Structurele oplossing |
| --- | --- | --- | --- |
| Afwezigheidsmelding (Out of Office) | Onderwerp bevat `Automatisch antwoord` of `Out of Office` | Sluiten als geen incident zonder terugkoppeling | Filterregel op onderwerp en header toevoegen |
| Dubbele melding (re-send of CC-keten) | Zelfde melder en probleem, ontbrekend meldingsnummer in onderwerp | Informatie overnemen in hoofdmelding en duplicaat koppelen of sluiten | Gebruiker instrueren te antwoorden op de TOPdesk-bevestiging |
| Monitoring- of printeralerts | Afzender zoals `noreply` of `alerts@contoso.local` met tientallen meldingen | Groeperen onder een bovenliggende melding of escaleren | Aparte importregel naar beheergroep of filter op ernst |
| Spam of externe reclame | Onbekende melder met algemene aanmelding | Sluiten met afsluitcode `Geen melding / Spam` en niet antwoorden | Afzender blokkeren in Exchange Online / mailfilter |

> [!VERIFIEER] De exacte filteropties voor mailimport (zoals reguliere expressies, koppelregels op meldingsnummer en afzender-uitsluiting) hangen af van de geactiveerde TOPdesk-versie en Mail Import-inrichting.

## Opschoonprocedure en filterregels

Voer bij de dagstart en halverwege de dag een korte triage uit op alle nieuwe meldingen met aanmeldwijze `E-mail`.

```text safe
Triage-stappen voor e-mailmeldingen:
1. Open het overzicht "Nieuwe e-mailmeldingen (niet toegewezen)".
2. Controleer eerst of het meldingsnummer uit een bestaand ticket ontbreekt in het onderwerp.
3. Voeg dubbele meldingen samen in het oudste actieve ticket en noteer het samengevoegde nummer.
4. Verwijder onnodige handtekening-afbeeldingen (zoals logo001.png) uit de bijlagen als ze verwarring geven.
5. Vul ontbrekende kernvelden aan: Melder, Object, Categorie, Impact, Urgentie en Behandelaarsgroep.
6. Sluit ruis (auto-replies, spam) met de juiste afsluitreden zonder automatische e-mail naar de afzender.
```

Leg voorgestelde filterregels voor de TOPdesk-beheerder overzichtelijk vast in een beheeroverzicht.

```yaml change
mail_import_rules:
  match_existing_call:
    subject_pattern: "M[0-9]{4}-[0-9]{4}"
    action: append_to_existing_call
  ignore_auto_replies:
    subject_contains: ["Automatisch antwoord", "Out of Office", "Undeliverable"]
    action: skip_import
  route_monitoring_alerts:
    sender_equals: "alerts@contoso.local"
    target_operator_group: "Systeembeheer 2e lijn"
    disable_auto_confirmation: true
```

## Voorbeeld

Tijdens de ochtendtriage om 08:30 ziet de eerstelijns medewerker vier geïmporteerde e-mails in de wachtrij van `contoso.local`.

```text output
Wachtrijcontrole e-mailimport (08:30)
------------------------------------------------------------
M2612-0141 | alerts@contoso.local   | SRV-01 (10.20.10.5) schijf 90% vol
  -> Actie : Gekoppeld aan actief incident M2612-0138, duplicaat gesloten (Geen mail verstuurd).
M2612-0142 | p.bakker@contoso.local | Automatisch antwoord: Vakantie tot 14 dec
  -> Actie : Gesloten met reden "Auto-reply / Geen melding" (Bevestigingsmail uitgeschakeld).
M2612-0143 | k.de.vries@contoso.local | Kan niet printen op 2e verdieping
  -> Actie : Object PRT-022 gekoppeld, categorie Printen ingevuld, in behandeling genomen.
M2612-0144 | promo@external.example | Gratis webinar cloudbeveiliging
  -> Actie : Gesloten als "Spam / Ongewenst", domein gemeld bij Exchange-beheerder.
```

## Veelvoorkomende fouten

- **Automatische bevestiging sturen op een auto-reply**: Hierdoor ontstaat een mail-loop waarbij TOPdesk en de mailbox van de gebruiker honderden meldingen genereren.
- **Duplicaten direct verwijderen zonder overname**: Belangrijke extra informatie of een screenshot uit de tweede e-mail gaat verloren als je die niet eerst overzet naar het hoofdticket.
- **Algemene melder laten staan**: Als een e-mail binnenkomt onder `Onbekende melder`, krijgt de gebruiker geen updates en klopt de registratie per afdeling niet.
- **Structurele ruis niet melden**: Blijven opschonen zonder de TOPdesk- of Exchange-beheerder een nieuwe filterregel te laten aanmaken kost elke week onnodig tijd.

## Controle achteraf

Controleer aan het einde van de triage of de wachtrij `Nieuwe e-mailmeldingen` leeg is, of geen enkel actief ticket meer onder `Onbekende melder` staat en of nieuwe afzenders voor filterregels zijn doorgegeven aan het beheerteam.

---
id: servicedesk-topdesk-heropende-meldingen-analyseren
title: Heropende meldingen in TOPdesk analyseren en verminderen
category: servicedesk
subcategory: TOPdesk & ITSM
description: Oorzaken van heropende meldingen in TOPdesk in kaart brengen via rapportages en gericht verbeteren in proces, kennisbank en communicatie.
kind: troubleshooting
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, ITSM, KPI, Problem Management]
tags: [topdesk, heropende-meldingen, reopen-rate, kpi, kwaliteitsbewaking, root-cause, fcr, servicedesk, rapportage, incidentmanagement, problem-management, itil]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [itil-incident-probleem-wijziging, sla-kpi-afspraken, topdesk-sla-statussen-doorlooptijd-bewaken, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: ITIL 4 & TOPdesk Rapportages | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een heropende melding betekent dat een gebruiker na het afmelden aangeeft dat het probleem toch niet is opgelost of snel terugkeert. Door heropende meldingen periodiek in TOPdesk te analyseren ontdek je zwakke plekken in oplossingen, communicatie of achterliggende infrastructuur en verhoog je de First Call Resolution (FCR).

## Veelvoorkomende oorzaken van heropenen

| Oorzaakcategorie | Signaal in het ticket | Gevolg voor servicedesk | Structurele verbetering |
| --- | --- | --- | --- |
| Te vroeg afgemeld | Ticket gesloten zonder akkoord of na een eenmalige herstart | Frustratie bij gebruiker en herwerk | Verificatiestap met gebruiker verplicht stellen voor afmelden |
| Alleen symptoom bestreden | Zelfde fout keert binnen 48 uur terug op `SRV-01` of werkstation | Stijgende werkdruk en lagere FCR | Probleemmelding (Problem Management) aanmaken voor grondoorzaak |
| Onduidelijke afsluitmail | Gebruiker reageert met een bedankje of vervolgvraag op een gesloten ticket | Onterechte heropening in de KPI | Afsluittekst verduidelijken en nieuwe vraag scheiden van oud ticket |
| Onvolledige kennisbank | Behandelaar voert verouderde workaround uit | Wisselende kwaliteit tussen medewerkers | Kennisartikel bijwerken en delen in het teamoverleg |

> [!VERIFIEER] De exacte kolomnamen en het al dan niet standaard bijhouden van het veld Aantal keer heropend verschillen per TOPdesk-inrichting en taalinstelling.

## Analyse uitvoeren via TOPdesk-overzicht en CSV-export

Maak in TOPdesk een selectie van meldingen van de afgelopen 30 dagen waarbij het ticket opnieuw is geopend (of statusovergang van `Afgemeld` naar `In behandeling` bevat) en exporteer deze naar CSV. Met een kort PowerShell-script groepeer je de aantallen snel per categorie en oorzaak.

```powershell safe
$export = Import-Csv -Path ".\topdesk_heropend_2026-11.csv" -Delimiter ";"

$export |
    Group-Object -Property Categorie, Behandelaarsgroep |
    Select-Object @{Name="Combinatie";Expression={$_.Name}}, Count |
    Sort-Object Count -Descending |
    Format-Table -AutoSize
```

Beoordeel daarna de top-3 categorieën inhoudelijk door per categorie vijf willekeurige tickets door te lezen en elke heropening te labelen (`Symptoombestrijding`, `Te vroeg afgemeld`, `Bedankmail`, `Nieuwe vraag`).

## Voorbeeld

Uit de maandanalyse over november bij `contoso.local` blijkt dat 22 van de 410 afgemelde tickets zijn heropend (reopen rate 5,4%). De PowerShell-samenvatting laat zien waar de grootste winst zit.

```text output
Combinatie                                   Count
----------                                   -----
Netwerk & VPN, Servicedesk 1e lijn               9
Bestandsserver SRV-01, Systeembeheer 2e lijn     6
E-mail & Outlook, Servicedesk 1e lijn            4
Printen, Servicedesk 1e lijn                     3

Steekproefbevindingen:
- Netwerk & VPN (9x): 6x tijdelijk opgelost door herstart, VPN-profiel naar 10.20.10.5 verliep opnieuw.
  -> Actie: Probleemmelding PRB-2612-04 aangemaakt en kennisartikel bijgewerkt.
- Bestandsserver SRV-01 (6x): 4x rechten op gedeelde map niet gerepliceerd voor afmelding.
  -> Actie: Controlevraag na opnieuw inloggen toegevoegd aan afmeldprocedure.
- E-mail & Outlook (4x): 3x gebruiker stuurde "Bedankt, het werkt!" waardoor ticket heropende.
  -> Actie: Afsluittekst aangepast met duidelijke melding over antwoorden op gesloten tickets.
```

## Veelvoorkomende fouten

- **Alleen op het percentage sturen**: Een reopen rate zonder inhoudelijke steekproef maakt geen onderscheid tussen echte technische fouten en bedankmailtjes.
- **Medewerkers individueel afrekenen**: Gebruik de analyse voor proces- en kennisverbetering, anders gaan behandelaars tickets onnodig lang openhouden.
- **Bedankreacties mee laten tellen als mislukte oplossing**: Registreer een losse afsluitreden of filter reacties zonder nieuwe storing zodat het verbeterplan op echte oorzaken focust.
- **Geen vervolgactie koppelen aan bevindingen**: Zonder nieuw kennisartikel of probleemmelding herhaalt dezelfde piek zich de volgende maand.

## Controle achteraf

Vergelijk na vier weken opnieuw de heropeningsratio in dezelfde TOPdesk-selectie en controleer of het aantal heropeningen binnen de aangepakte categorieën aantoonbaar is gedaald.

---
id: servicedesk-topdesk-terugbelverzoek-afspraken-vastleggen
title: Terugbelverzoeken en klantafspraken vastleggen in TOPdesk
category: servicedesk
subcategory: TOPdesk & ITSM
description: Terugbelverzoeken en tijdslotafspraken eenduidig registreren, opvolgen en overdragen in TOPdesk zodat afspraken met gebruikers worden nagekomen.
kind: template
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, ITSM, Klantcommunicatie, SLA]
tags: [topdesk, terugbelverzoek, callback, klantafspraken, opvolging, statusbeheer, servicedesk, communicatie, sla, overdracht, sjabloon, eerstelijn]
wp: [B1-K2-W1, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, sla-kpi-afspraken, servicedesk-topdesk-snelkoppelingen-sjablonen-sneller-werken]
status: practice
errorcodes: []
source: TOPdesk Servicedesk Best Practices | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een probleem niet direct tijdens het eerste contact kan worden opgelost of een gebruiker op een vast moment beschikbaar is, leg je een terugbelverzoek vast. Een strakke registratie in TOPdesk zorgt ervoor dat elke collega het verzoek kan overnemen en de gebruiker nooit onnodig hoeft te wachten.

## Verplichte velden bij een terugbelverzoek

| Veld in TOPdesk | Wat leg je vast | Waarom verplicht | Voorbeeldwaarde |
| --- | --- | --- | --- |
| Telefoonnummer | Direct nummer waarop de gebruiker bereikbaar is | Voorkomt bellen naar het algemene receptienummer | `06-12345678` of toestel `412` |
| Afgesproken tijdslot | Datum en concreet tijdvak (bijv. 30-60 minuten) | Maakt opvolging meetbaar en voorkomt misverstanden | `03-12-2026 tussen 10:00 en 10:30` |
| Status | Passende wachtstatus zoals `Ingepland` of `Wachten op gebruiker` | Houdt overzichtelijk welke tickets op een afspraak wachten | `Ingepland` |
| Behandelaar / groep | Specifieke behandelaar of gedeelde wachtrij bij ploegendienst | Voorkomt dat een afspraak blijft liggen bij afwezigheid | `Servicedesk 1e lijn` |
| Actieveld (reden + pogingen) | Korte samenvatting en log van elke belpoging | Collega kan gesprek direct voorbereid starten | `Mee kijken via Remote Support op WKS-019` |

> [!VERIFIEER] Controleer in de interne servicedesk-afspraken of de status Wachten op gebruiker de SLA-klok pauzeert en na hoeveel mislukte belpogingen een ticket mag worden afgesloten.

## Sjabloon voor terugbelverzoek en pogingenlog

Plaats dit blok bovenaan in het actieveld of in de interne notitie zodra je een terugbelafspraak maakt.

```text safe
=== TERUGBELAFSPRAAK ===
Contactpersoon : [Naam melder]
Telefoonnummer : [Direct nummer / mobiel]
Tijdslot       : [DD-MM-JJJJ tussen HH:MM en HH:MM]
Onderwerp      : [Korte omschrijving probleem + apparaat/object]
Benodigdheden  : [Bijv. Remote Support, admin-account, gebruiker op kantoor]

--- Belpogingen (3-pogingenprotocol) ---
Poging 1: [Datum + tijd] - [Uitkomst, bijv. geen gehoor, voicemail + mail verstuurd]
Poging 2: [Datum + tijd] - [Uitkomst]
Poging 3: [Datum + tijd] - [Uitkomst / slotbericht]
```

Houd het 3-pogingenprotocol aan: bereik je de gebruiker niet op het afgesproken tijdstip, laat dan een korte voicemail achter en stuur direct een e-mail vanuit het TOPdesk-ticket met een nieuw tijdvoorstel.

## Voorbeeld

Een gebruiker op werkstation `WKS-019.contoso.local` meldt dat de netwerkschijf op `SRV-01` (`10.20.10.5`) niet verbindt, maar moet een vergadering in. De servicedesk legt het terugbelverzoek vast en handelt het na een tweede poging af.

```text output
Meldingsnummer : M2612-0184
Melder         : s.vermeer@contoso.local (Sanne Vermeer)
Status         : Ingepland -> Afgemeld

=== TERUGBELAFSPRAAK ===
Contactpersoon : Sanne Vermeer
Telefoonnummer : 06-55501928
Tijdslot       : 02-12-2026 tussen 14:00 en 14:30
Onderwerp      : Netwerkschijf H: op SRV-01 (10.20.10.5) geeft fout bij openen op WKS-019
Benodigdheden  : Gebruiker ingelogd op WKS-019 met werkende VPN-verbinding

--- Belpogingen ---
Poging 1: 02-12-2026 14:05 - Geen gehoor; korte e-mail vanuit TOPdesk verstuurd met nieuw voorstel 15:00.
Poging 2: 02-12-2026 15:02 - Gesproken met melder. Referentiecache gewist en schijf H: opnieuw gekoppeld.
          Samen getest met openen van map Projecten op SRV-01; werkt weer. Akkoord voor afmelden.
```

## Veelvoorkomende fouten

- **Geen concreet tijdvak afspreken**: Noteren `we bellen vanmiddag terug` leidt tot gemiste oproepen en ontevreden gebruikers.
- **Alleen op eigen naam laten staan voor een vrije dag**: Draag openstaande terugbelverzoeken voor het einde van je dienst altijd over aan de behandelaarsgroep.
- **Belpogingen niet vastleggen**: Zonder tijdstempel en uitkomst in het actieveld kun je niet aantonen dat de afspraak is nagekomen.
- **Nieuw telefoonnummer niet controleren**: Gebruikers werken regelmatig thuis of mobiel; bevestig altijd het juiste nummer tijdens de intake.

## Controle achteraf

Controleer bij het afsluiten van je dienst het TOPdesk-overzicht met geplande terugbelafspraken voor vandaag en morgen. Zorg dat elke niet-gehaalde afspraak opnieuw is ingepland met een update naar de gebruiker en dat afspraken voor je vrije dag zijn overgedragen aan een collega.

---
id: servicedesk-topdesk-zelfservice-faq-taalniveau-b1
title: Zelfservice-FAQ voor TOPdesk schrijven op taalniveau B1
category: servicedesk
subcategory: Kennisbeheer & Zelfservice
description: Begrijpelijke kennisartikelen en FAQ-items voor de TOPdesk Self-Service Portal schrijven op taalniveau B1 om het aantal standaardmeldingen te verlagen.
kind: template
platform: TOPdesk Self-Service Portal / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk SSP, Kennisbeheer, Taalniveau B1, Zelfservice]
tags: [topdesk, zelfservice, ssp, faq, taalniveau-b1, kennisbank, kennisartikel, shift-left, gebruikerscommunicatie, leesbaarheid, servicedesk, kb]
wp: [B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [kennisartikel-schrijven-kb, servicedesk-topdesk-snelkoppelingen-sjablonen-sneller-werken, servicedesk-topdesk-heropende-meldingen-analyseren, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Kennisbeheer & Rijksoverheid Taalniveau B1 | https://www.topdesk.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met duidelijke veelgestelde vragen (FAQ) in het TOPdesk Self-Service Portal (SSP) lossen medewerkers eenvoudige ICT-vragen zelf op zonder te bellen of mailen. Door op taalniveau B1 te schrijven begrijpt bijna elke gebruiker de uitleg in een keer, wat tijd bespaart voor zowel de medewerker als de servicedesk.

## Kenmerken van taalniveau B1 voor eindgebruikers

| Aspect | Vermijd (vakjargon / C1) | Gebruik liever (taalniveau B1) | Effect voor de gebruiker |
| --- | --- | --- | --- |
| Zinslengte | Lange zinnen met meerdere bijzinnen | Korte zinnen van maximaal 12 tot 15 woorden | Snel te scannen tijdens het werk |
| Woordkeuze | `Authenticatie via Kerberos is verlopen` | `Uw wachtwoord is verlopen` | Direct duidelijk zonder ICT-kennis |
| Schrijfvorm | Lijdende vorm (`Er dient opnieuw te worden ingelogd`) | Actieve vorm (`Log opnieuw in`) | Gebruiker weet precies wat die moet doen |
| Structuur | Doorlopende lap tekst | Tussenkoppen en genummerde stappen (1 actie per stap) | Minder kans op fouten tijdens uitvoeren |

> [!VERIFIEER] De zichtbaarheid van kennisitems in het TOPdesk Self-Service Portal (voor alle medewerkers of per afdeling) hangt af van de rechten- en portaalinrichting in jouw TOPdesk-omgeving.

## FAQ-sjabloon voor het Self-Service Portal

Gebruik een vaste opbouw zodat elke gebruiker de pagina direct herkent en snel vindt wat nodig is.

```text safe
Titel (als vraag of herkenbare taak):
Hoe [doe ik taak X] op mijn [werkplek/laptop]?

Wanneer gebruikt u deze uitleg?
Gebruik deze stappen als [korte herkenbare situatie in 1-2 zinnen].

Wat heeft u nodig?
- [Benodigdheid 1, bijv. uw werkmailadres]
- [Benodigdheid 2, bijv. uw telefoon voor de code]

Stappenplan:
1. Open [naam van programma of website].
2. Klik op [exacte naam van de knop].
3. Vul [gegeven] in en klik op [Opslaan / Volgende].
4. Controleer of [verwacht resultaat zichtbaar is].

Lukt het nog niet?
Maak dan een melding aan via het Self-Service Portal. Vermeld daarbij:
- uw apparaatnummer (staat op de sticker op uw laptop);
- de foutmelding die u op het scherm ziet.
```

## Voorbeeld

Hieronder staat een uitgewerkt B1-kennisartikel voor het Self-Service Portal van `contoso.local`. Technische termen zoals Active Directory, `SRV-01` en DNS-cache blijven bewust buiten de klanttekst.

```text output
Kennisitem : KI-0087 (Zichtbaar in Self-Service Portal)
Titel      : Ik kan niet inloggen na mijn vakantie, wat moet ik doen?

Wanneer gebruikt u deze uitleg?
U bent langer dan 2 weken niet op kantoor geweest en uw laptop geeft een fout bij het inloggen.

Wat heeft u nodig?
- Een werkende internetverbinding (thuis of op kantoor).
- Uw huidige wachtwoord.

Stappenplan:
1. Sluit uw laptop aan op internet via wifi of een netwerkkabel.
2. Start de laptop opnieuw op en log in met uw gewone wachtwoord.
3. Krijgt u de melding dat uw wachtwoord is verlopen? Klik dan op "Wachtwoord wijzigen".
4. Kies een nieuw wachtwoord van minimaal 12 tekens met letters, cijfers en een leesteken.
5. Open daarna het VPN-programma en maak verbinding met contoso.local.

Lukt het nog niet?
Bel de servicedesk op toestel 400 of laat een collega een melding aanmaken.
Geef uw werkstationnummer (bijvoorbeeld WKS-042) en de exacte foutmelding door.
```

## Veelvoorkomende fouten

- **Intern beheerjargon overnemen**: Termen als `GPO forceren`, `DNS flushen` of `IP 10.20.10.5` schrikken eindgebruikers af en horen in het interne beheerartikel, niet in het SSP.
- **Meerdere handelingen in een stap stoppen**: Splits elke klik of keuze op in een eigen genummerde stap zodat de gebruiker niets overslaat.
- **Zoekwoorden vergeten in titel en tags**: Gebruikers zoeken op `kan niet printen` en niet op `spooler-service`; gebruik gewone spreektaal in titel en trefwoorden.
- **Verouderde screenshots laten staan**: Na een Windows- of Office-update kloppen knopnamen soms niet meer; plan een halfjaarlijkse review in TOPdesk.

## Controle achteraf

Laat het conceptartikel door een collega buiten de IT-afdeling of een nieuwe stagiair testen: kan diegene het stappenplan zonder extra uitleg uitvoeren en klopt elke knopnaam met de huidige omgeving? Zet daarna pas de status in TOPdesk op `Gepubliceerd voor Self-Service Portal`.
