---
id: sd-fin-ticket-overdracht-vakantie-afwezigheid
title: Lopende tickets overdragen voor vakantie of afwezigheid zonder SLA-verloop
category: servicedesk
subcategory: Communicatie en proces
description: Draag openstaande tickets gestructureerd over voor een vrije dag of vakantie zodat SLA-streeftijden niet verlopen en gebruikers niet hoeven te wachten.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [ticketoverdracht, vakantie, afwezigheid, SLA, wachtrij, behandelaar, continuiteit, TOPdesk, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-dienstoverdracht-dagstart-wachtdienst-checklist, ticketkwaliteit-escalatiematrix, servicedesk-topdesk-wachtrij-triage-piekdrukte, sd-fin-servicedesk-balie-bezoekers-workflow]
status: practice
errorcodes: []
source: ITIL-servicedeskpraktijk en TOPdesk-werkprocessen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een servicedeskmedewerker met vakantie gaat of een of meer dagen afwezig is, blijven openstaande meldingen op persoonlijke naam al snel stilvallen. Gebruikers krijgen geen reactie, lopende leveranciersaanvragen verlopen en SLA-streeftijden worden overschreden. Met een vaste overdrachtsprocedure zorg je dat elke lopende melding op tijd wordt afgerond, warm wordt overgedragen aan een collega of teruggezet wordt naar de groepswachtrij met een duidelijke vervolgactie.

> [!VERIFIEER]
> Controleer altijd de lokale afspraken binnen je team over wanneer tickets op de groepswachtrij mogen worden teruggezet en welke meldingen verplicht op naam van een vervanger moeten staan.

## Diagnose en oorzaken

| Situatie bij afwezigheid | Risico voor gebruiker en SLA | Directe actie voor vertrek |
| --- | --- | --- |
| Ticket blijft op persoonlijke naam staan met status `In behandeling` | Niemand ziet de reactie van de gebruiker; SLA verloopt ongemerkt | Rond het ticket af of wijs het toe aan een vervanger of groepswachtrij |
| Ticket staat op `Wacht op gebruiker` zonder duidelijke einddatum | Antwoord van gebruiker heropent het ticket in een onbewaakte persoonlijke lijst | Noteer vervolgactie en zet behandelaar op vervanger of teamwachtrij |
| Externe leverancier of 2e lijn is ingeschakeld zonder referentienummer | Collega kan de status niet opvragen bij leverancier of 2e lijn | Leg extern zaaknummer, contactkanaal en laatste afspraak vast in het ticket |
| Hoog-prioriteit ticket (P1/P2) of gevoelige klacht wordt alleen schriftelijk overgedragen | Context, emotie of tijdsdruk gaat verloren bij overname | Voer een korte mondelinge (warme) overdracht uit met de vervanger |
| Uitstaande afspraak met gebruiker valt in de verlofperiode | Gebruiker wacht tevergeefs op een telefoontje of werkplekbezoek | Verplaats de afspraak vooraf of draag de afspraak expliciet over |

## Stappenplan

1. **Begin 2 werkdagen voor vertrek met opschonen:** Filter in TOPdesk op alle openstaande meldingen op jouw naam, inclusief meldingen met status `Wacht op gebruiker` en `Wacht op leverancier`.
2. **Sluit wat afgerond kan worden:** Bel of mail gebruikers bij bijna afgeronde tickets om te bevestigen of de oplossing werkt, zodat je zo min mogelijk open posten overdraagt.
3. **Werk elk blijvend ticket bij met een overdrachtsnotitie:** Beschrijf kort wat het probleem is, wat al is getest, waarop wordt gewacht en wat de eerstvolgende actie met deadline is.
4. **Kies de juiste bestemming per ticket:**
   - Standaardmeldingen zonder directe deadline: zet terug naar de behandelaarsgroep (`Behandelaar` leegmaken) zodat het team ze vanuit de gezamenlijke wachtrij oppakt.
   - Complexe, spoedeisende of lopende afspraken: wijs direct toe aan een met naam afgesproken vervanger.
5. **Doe een warme overdracht voor prioriteitstickets:** Loop de overgedragen tickets op naam kort samen door met je vervanger (bijvoorbeeld tijdens de dagstart of een 10-minutengesprek).
6. **Stel afwezigheidsmelding en status in:** Activeer je out-of-office in Outlook met het algemene servicedesknummer en e-mailadres (nooit alleen een persoonlijke collega zonder afspraak) en meld je af uit de telefonische wachtrij.

```text safe
=== OVERDRACHTSNOTITIE IN TICKET (VOOR AFWEZIGHEID) ===
Overdracht wegens : Verlof [startdatum] t/m [einddatum]
Overgedragen aan  : [Naam vervanger of Behandelaarsgroep Servicedesk 1e lijn]
Huidige status    : [Bijv. Wacht op reactie gebruiker / Wacht op leverancier]
Wat is al gedaan  : [Korte opsomming van uitgevoerde diagnose en stappen]
Openstaande actie : [Exacte volgende stap die uitgevoerd moet worden]
Deadline / SLA    : [Datum en tijd van streeftijd of belafspraak]
Extern referentie : [Leveranciersnummer / 2e-lijns ticket, of n.v.t.]
```

## Voorbeeld

Hieronder zie je een duidelijke overdrachtsnotitie in TOPdesk voor een melding die tijdens een week vakantie door een collega wordt bewaakt.

```text output
Meldingsnummer   : M2612-0318
Aanmelder        : L. Vermeer (Inkoop)
Korte omschrijving: Dockingstation herkent tweede monitor niet na vervanging kabel
Prioriteit       : P3 (Streeftijd: 17-12-2026 15:00)
Vorige behandelaar: J. de Vries -> Overgedragen aan: M. Jansen

Interne overdrachtsnotitie (14-12-2026 15:40):
- Overdracht wegens : Vakantie 15-12 t/m 21-12.
- Wat is al gedaan  : HDMI- en DisplayPort-kabel getest op werkplek B2.14;
                      monitor werkt direct op laptop, maar niet via USB-C dock
                      (asset DOCK-0412). Firmware-update dock gaf geen verbetering.
- Openstaande actie : Nieuw vervangend dockingstation is aangevraagd bij magazijn
                      (order MAG-884, levering verwacht 16-12 ochtend).
                      Zodra binnen: omruilen met L. Vermeer en tweede scherm testen.
- Afspraak          : Gebruiker is geinformeerd dat M. Jansen uiterlijk 16-12
                      14:00 contact opneemt voor de omruil.
```

## Veelvoorkomende fouten

- **Pas op het laatste kwartier voor vertrek beginnen:** Daardoor ontbreekt tijd om gebruikers nog te bellen of een collega echt mee te nemen in de context.
- **Alleen een overzichtje mailen in plaats van het ticket bijwerken:** Als de vervanger onverwacht ziek wordt, kan niemand anders de status terugvinden in het ITSM-systeem.
- **Tickets in `Wacht op gebruiker` vergeten:** Zodra een gebruiker de volgende dag reageert, springt het ticket terug op actief in de lijst van de afwezige medewerker.
- **Geen terugkoppeling aan de gebruiker geven:** Bij lopende afspraken raakt een gebruiker het vertrouwen kwijt als zonder bericht opeens een andere collega belt of helemaal niemand reageert.

## Controle achteraf

Controleer op je laatste werkdag vlak voor vertrek of je persoonlijke openstaande wachtrij op nul staat (of alleen bewust geparkeerde tickets bevat volgens teamafspraak). Bevestig kort met je teamleider of vervanger dat alle prioriteitsmeldingen zijn overgenomen. Bij terugkomst controleer je eerst de overgedragen tickets op afhandeling voordat je opnieuw contact opneemt met een gebruiker, zodat je geen dubbele acties uitvoert.

---
id: sd-fin-herhaalde-klacht-omzetten-naar-probleem
title: Terugkerende servicedesk-incidenten omzetten naar Problem Management
category: servicedesk
subcategory: TOPdesk en ITSM
description: Herken wanneer terugkerende incidenten op de servicedesk een structurele oorzaak hebben en zet deze onderbouwd door naar Problem Management.
kind: procedure
platform: TOPdesk / ITSM
difficulty: gemiddeld
tech: [ITIL, TOPdesk, Problem Management]
tags: [problem management, incident, trendanalyse, root cause, workaround, KEDB, herhaalde meldingen, escalatie, ITIL]
wp: [B1-K1-W2, P2-K2-W2]
related: [itil-problem-management-root-cause-kedb, ticketkwaliteit-escalatiematrix, servicedesk-topdesk-wachtrij-triage-piekdrukte, sd-fin-ticket-overdracht-vakantie-afwezigheid]
status: practice
errorcodes: []
source: ITIL 4 Problem Management-richtlijnen en servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een drukke servicedesk lossen medewerkers dagelijks incidenten op met snelle herstelacties, zoals een herstart, het legen van een cache of het opnieuw aanmelden van een profiel. Wanneer dezelfde klacht steeds terugkeert bij een of meerdere gebruikers, kost het blijven blussen van losse incidenten veel tijd en veroorzaakt het frustratie. Dit artikel legt uit wanneer en hoe je een reeks terugkerende incidenten bundelt en doorzet naar Problem Management om de onderliggende oorzaak (*root cause*) structureel op te lossen.

> [!VERIFIEER]
> De exacte drempelwaarde (bijvoorbeeld 3 identieke incidenten binnen 7 dagen of 5 binnen een maand) en het registratieproces voor een Probleem kunnen per organisatie verschillen. Raadpleeg het lokale Problem Management-beleid.

## Diagnose en oorzaken

| Signaal in de wachtrij | Wat dit betekent voor Problem Management | Directe actie op de 1e lijn |
| --- | --- | --- |
| Meerdere gebruikers melden dezelfde fout na een recente update of wijziging | Waarschijnlijke regressie of configuratiefout uit een recente Change | Koppel alle meldingen aan elkaar en controleer recente wijzigingen met 2e lijn |
| Dezelfde gebruiker belt 3 keer in korte tijd voor exact dezelfde storing | Workaround lost symptoom op, maar onderliggende oorzaak blijft bestaan | Stop met herhalen van dezelfde snelle fix; verzamel logboeken en maak probleemvoorstel |
| Verschillende collega's lossen vergelijkbare meldingen elk op een andere manier op | Gebrek aan bekende fout (*Known Error*) en uniforme workaround | Bundel voorbeelden en vraag Problem Management om KEDB-artikel en onderzoek |
| Terugkerende klacht met hoge gezamenlijke tijdsbesteding, maar lage individuele prioriteit | Structurele werkdruk en verborgen productiviteitsverlies voor de organisatie | Maak de totale impact zichtbaar (aantal tickets x gemiddelde behandeltijd) |

## Stappenplan

1. **Herken het patroon in TOPdesk:** Zoek op categorie, subcategorie, object (bijvoorbeeld laptopmodel of applicatie) en fouttekst over de afgelopen 14 tot 30 dagen.
2. **Verifieer de overeenkomsten:** Controleer of de incidenten echt dezelfde symptomen en context delen (zoals hetzelfde besturingssysteem, dezelfde VPN-clientversie, dezelfde afdeling of hetzelfde tijdstip).
3. **Beoordeel de drempelcriteria:** Zet een probleemvoorstel op zodra een van deze signalen geldt:
   - Minimaal 3 tot 5 vergelijkbare incidenten binnen een korte periode zonder structurele oplossing.
   - Een incident met hoge impact waarvan de oorzaak na herstel onbekend blijft.
   - Een terugkerende klacht waarbij alleen een tijdelijke workaround helpt.
4. **Verzamel bewijsmateriaal voor de 2e lijn / Problem Manager:** Voeg minimaal 3 representatieve meldingsnummers toe, plus exacte tijdstippen, gebruikersomgeving, foutmeldingen en wat de workaround is.
5. **Registreer of vraag het Probleem aan en koppel de incidenten:** Maak (als je rechten hebt) een probleemrecord aan of dien een probleemvoorstel in bij de Problem Manager en koppel alle gerelateerde incidenten aan het probleem.
6. **Leg de tijdelijke workaround vast:** Zorg dat collega's op de 1e lijn weten hoe ze nieuwe gebruikers direct kunnen helpen en dat ze nieuwe voorvallen aan hetzelfde probleem koppelen.

```text safe
=== SJABLOON PROBLEEMVOORSTEL (1E LIJN NAAR PROBLEM MANAGEMENT) ===
Titel probleem     : [Korte, feitelijke omschrijving van het terugkerende symptoom]
Periode en omvang  : [Aantal incidenten in periode X, getroffen afdelingen/systemen]
Gekoppelde tickets : [M2612-0102, M2612-0145, M2612-0189, M2612-0211]
Gemeenschappelijk  : [Apparaattype / OS-versie / Applicatieversie / Recente update]
Symptoom           : [Exacte klacht of foutmelding zoals door gebruikers ervaren]
Huidige workaround : [Wat de 1e lijn nu doet om de gebruiker tijdelijk verder te helpen]
Business-impact    : [Gemiddelde uitvaltijd per gebruiker + totale tijd servicedesk]
Vraag aan 2e lijn  : [Onderzoek root cause + bevestiging of workaround veilig is]
```

## Voorbeeld

Hieronder staat een realistisch probleemvoorstel dat een 1e-lijns medewerker opstelt na zes vergelijkbare meldingen in een week.

```text output
Probleemvoorstel : PRB-2612-0014 (Ingediend door: Servicedesk 1e lijn)
Titel            : VPN-verbinding verbreekt na ontwaakstand Windows 11 en herstelt niet automatisch
Omvang           : 6 incidenten tussen 07-12-2026 en 12-12-2026 (allemaal thuiswerkers)
Gekoppelde tickets: M2612-0091, M2612-0118, M2612-0134, M2612-0162, M2612-0195, M2612-0208
Gemeenschappelijk:
- OS      : Windows 11 24H2 op zakelijke laptops type L14 Gen 4
- Context : Treedt op nadat laptop > 30 minuten in slaapstand heeft gestaan
- Wijziging: Mogelijk samenhangend met recente netwerkdriver-update op 06-12-2026

Huidige workaround op 1e lijn:
- VPN-client volledig afsluiten via systeemvak en opnieuw aanmelden, of laptop herstarten.
- Gebruiker is gemiddeld 15 minuten onderbroken; 1e lijn besteedt ca. 12 min per ticket.

Actie gevraagd:
- Root cause onderzoeken door Werkplekbeheer / Netwerkbeheer.
- Workaround publiceren in kennisbank (KEDB) zodat 1e lijn nieuwe meldingen direct koppelt.
```

## Veelvoorkomende fouten

- **Te laat signaleren omdat incidenten onder verschillende categorieën staan:** Als elke medewerker een andere subcategorie kiest, valt het patroon in rapportages niet op.
- **Incident en Probleem door elkaar halen:** Een lopend gebruikersincident sluit je zodra de gebruiker weer kan werken (eventueel met workaround); het onderzoek naar de blijvende oorzaak loopt apart verder in het probleemrecord.
- **Geen bewijs of ticketnummers meesturen:** Een losse opmerking als "de VPN doet de laatste tijd raar" geeft de 2e lijn geen aanknopingspunt voor onderzoek.
- **Workaround niet delen met het team:** Zonder gedeelde werkinstructie blijft elke collega opnieuw het wiel uitvinden bij elke nieuwe melding.

## Escalatie en afronding

Zorg dat alle individuele gebruikers op de hoogte zijn van de tijdelijke workaround en sluit hun incidenten zodra zij weer kunnen werken, terwijl de koppeling met het probleemrecord behouden blijft. Volg tijdens het wekelijkse teamoverleg of de probleemreview de voortgang op en werk het kennisbankartikel bij zodra Problem Management een definitieve oplossing (*Change*) heeft doorgevoerd.

---
id: sd-fin-verificatie-terugbelnummer-identiteit
title: Identiteit van een beller verifiëren bij gevoelige servicedeskaanvragen
category: servicedesk
subcategory: Communicatie en proces
description: Voorkom social engineering en accountovername door bellers streng en aantoonbaar te verifiëren via een onafhankelijk terugbelnummer bij gevoelige aanvragen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicedesk, IAM, Microsoft Entra ID, ITIL]
tags: [identiteitscontrole, verificatie, terugbelprocedure, MFA-reset, wachtwoordreset, social engineering, beveiliging, vishing, rechten]
wp: [B1-K1-W1, B1-K1-W3]
related: [servicedesk-wachtwoordreset-identiteitscontrole-social-engineering, servicedesk-topdesk-privacy-avg-ticketregistratie, ticketkwaliteit-escalatiematrix, sd-fin-gebruikershandleiding-screenshots-privacy]
status: practice
errorcodes: []
source: NCSC-richtlijnen tegen social engineering en ITIL-servicedeskpraktijk | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers gebruiken steeds vaker telefoongesprekken (*vishing*) om servicedeskmedewerkers te overtuigen een wachtwoord te resetten, MFA opnieuw in te stellen of extra rechten toe te kennen. Door onder tijdsdruk te bellen of zich voor te doen als een leidinggevende of nieuwe medewerker proberen zij de identiteitscontrole te omzeilen. Met een vaste verificatie- en terugbelprocedure bescherm je accounts en bedrijfsgegevens zonder de legitieme gebruiker onnodig te hinderen.

> [!VERIFIEER]
> Gebruik altijd de officieel vastgestelde verificatiemethode van jouw organisatie (zoals een geregistreerd zakelijk mobiel nummer in het HR-systeem, een videocall met legitimatie of bevestiging door de leidinggevende). Wijzig deze procedure nooit op verzoek van een beller.

## Diagnose en oorzaken

| Aanvraag of risicosignaal | Dreiging of kwetsbaarheid | Vereiste verificatieactie |
| --- | --- | --- |
| Verzoek om MFA-reset of toevoegen van nieuw authenticatieapparaat | Directe route naar volledige accountovername (MFA-bypass) | Hoogste verificatieniveau: terugbellen op geregistreerd nummer of videoverificatie / goedkeuring leidinggevende |
| Wachtwoordreset namens een collega of directielid | Mogelijke impersonatie of spoofing van afzender/beller | Nooit uitvoeren op verzoek van een derde zonder formeel geverifieerde machtiging en controle bij de accounteigenaar |
| Beller geeft een nieuw of alternatief telefoonnummer op om teruggebeld te worden | Aanvaller stuurt terugbelactie naar eigen toestel | Weiger het opgegeven nummer; gebruik uitsluitend het nummer dat al in HR/AD/TOPdesk geregistreerd staat |
| Sterke tijdsdruk, boosheid of verwijzing naar "belangrijke vergadering" | Klassieke social-engineeringtechniek om controle over te slaan | Blijf kalm, toon begrip maar houd strikt vast aan het volledige verificatieprotocol |
| Verzoek om verhoogde rechten (bijv. beheerder of toegang tot financiële map) | Ongeautoriseerde privilege-escalatie | Identiteit verifiëren én schriftelijke goedkeuring van de gegevens- of proceseigenaar vastleggen |

## Stappenplan

1. **Bepaal het risiconiveau van de aanvraag:** Markeer wachtwoordresets, MFA-resets, ontgrendelingen bij verdachte activiteit, mailboxmachtigingen en rechtenwijzigingen altijd als gevoelige aanvragen.
2. **Zoek het account op in de bronregistratie:** Controleer de gegevens van de medewerker in TOPdesk, Active Directory / Microsoft Entra ID of het gekoppelde HR-overzicht. Vertrouw nooit blind op nummerweergave (*Caller ID* kan gespooft zijn).
3. **Voer de terugbelcontrole uit op een bekend nummer:**
   - Zeg de beller vriendelijk dat je voor de veiligheid terugbelt op het bij de organisatie bekende telefoonnummer.
   - Verbreek de verbinding en kies zelf handmatig het geregistreerde zakelijke nummer uit het bronsysteem (nooit via "opnieuw bellen" en nooit op een nummer dat de beller net dicteerde).
4. **Gebruik een terugvaloptie als het geregistreerde nummer onbereikbaar is:**
   - Bijvoorbeeld wanneer de telefoon van de medewerker gestolen of defect is: vraag een korte videoverificatie (Teams) aan via een vertrouwd apparaat, laat de directe leidinggevende de aanvraag telefonisch via diens geregistreerde nummer bevestigen, of laat de medewerker fysiek langskomen bij de balie met een geldig identiteitsbewijs.
5. **Voer de wijziging veilig uit:** Deel tijdelijke wachtwoorden of Temporary Access Pass (TAP) nooit via onbeveiligde e-mail aan een privéadres en noteer het wachtwoord zelf nooit in het ticket.
6. **Leg de verificatiemethode vast in het ticket:** Noteer *hoe* je de identiteit hebt vastgesteld (bijvoorbeeld "Teruggebeld op geregistreerd zakelijk nummer uit TOPdesk"), zonder gevoelige verificatieantwoorden of identiteitsnummers op te slaan.

```text safe
=== GESPREKSSCRIPT VERIFICATIE EN TERUGBELPROCEDURE ===
1. Erkenning zonder toegeven:
   "Ik help u graag zo snel mogelijk met de MFA-reset. Omdat dit om
   toegang tot uw account gaat, volg ik eerst onze standaard veiligheidscontrole."

2. Aankondigen terugbelactie:
   "Ik verbreek nu dit gesprek en bel u direct terug op het zakelijke
   telefoonnummer dat bij ons in het systeem geregistreerd staat."

3. Bij bezwaar of alternatief nummer:
   "Ik begrijp dat uw zakelijke toestel nu niet bereikbaar is. Ik mag helaas
   niet terugbellen op een onbekend nummer. Als alternatief kan ik via uw
   leidinggevende verifiëren of kunnen we een korte videocontrole doen."

4. Registratie in ticket (veilig):
   Verificatiemethode: Teruggebeld op geregistreerd nummer (TOPdesk-persoonskaart).
   Resultaat         : Identiteit bevestigd op [datum/tijd] door [behandelaar].
```

## Voorbeeld

Hieronder zie je twee ticketnotities: een geslaagde verificatie en een terecht geweigerde aanvraag bij een verdacht gesprek.

```text output
--- Voorbeeld A: Goedgekeurde MFA-reset ---
Meldingsnummer : M2612-0409
Aanvraag       : MFA-reset na aanschaf nieuwe zakelijke telefoon
Verificatie    : Gebruiker gebeld op geregistreerd zakelijk nummer uit TOPdesk.
                 Omdat oude toestel defect was, aanvullend bevestiging verkregen
                 van directe teamleider (R. Smit) via diens geregistreerde nummer.
Uitgevoerd     : MFA-registratie opnieuw vereist in Microsoft Entra ID;
                 eenmalige Temporary Access Pass (geldig 30 min) mondeling verstrekt.
Status         : Opgelost en gesloten.

--- Voorbeeld B: Verdachte aanvraag geweigerd en geescaleerd ---
Meldingsnummer : M2612-0412
Aanvraag       : Beller vraagt met spoed om wachtwoord- en MFA-reset voor CFO
Signaal        : Beller belde met anoniem nummer, weigerde terugbelactie op
                 geregistreerd nummer en eiste directe uitvoering wegens boardmeeting.
Actie          : Aanvraag geweigerd conform verificatiebeleid.
                 Geen wijzigingen aan account uitgevoerd.
Escalatie      : Gemeld bij Security Operations / CISO als mogelijke vishing-poging
                 (tijdstip 11:14, beller vroeg specifiek naar MFA-reset).
```

## Veelvoorkomende fouten

- **Vertrouwen op nummerweergave of bekende stem:** Telefoonnummers zijn eenvoudig te spoofen en stemmen kunnen overtuigend worden nagebootst.
- **Alleen vragen naar openbare gegevens:** Geboortedatum, functietitel, e-mailadres of naam van een manager zijn vaak publiek vindbaar via LinkedIn of datalekken en zijn onvoldoende voor gevoelige acties.
- **Gevoelige gegevens in het ticket opschrijven:** Noteer nooit een BSN, paspoortnummer, tijdelijk wachtwoord of herstelcode in de meldingstekst.
- **Uitzondering maken voor hooggeplaatste medewerkers:** Juist directieleden en systeembeheerders zijn populaire doelwitten voor gerichte aanvallen; het beleid geldt voor iedereen zonder uitzondering.

## Controle achteraf

Controleer na het uitvoeren van een wachtwoord- of MFA-reset of de gebruiker direct kan aanmelden en of de oude, verloren authenticatiemethode is verwijderd. Merk je tijdens het gesprek verdachte signalen of een duidelijke social-engineeringpoging? Meld dit direct bij het beveiligingsteam (SOC/Information Security) en informeer eventueel de echte accounteigenaar via een vertrouwd kanaal.

---
id: sd-fin-gebruikershandleiding-screenshots-privacy
title: Gebruikersinstructies en screenshots maken zonder persoonsgegevens te lekken
category: servicedesk
subcategory: Communicatie en proces
description: Maak duidelijke gebruikershandleidingen en schermafbeeldingen voor de kennisbank zonder onbedoeld persoons-, klant- of systeemgegevens zichtbaar te laten.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Servicedesk, AVG, Kennisbeheer]
tags: [gebruikershandleiding, screenshots, privacy, AVG, anonimiseren, kennisbank, werkinstructie, datalek, Knipprogramma]
wp: [B1-K1-W3, B1-K3-W2]
related: [gebruikersinstructie-schrijven, servicedesk-topdesk-privacy-avg-ticketregistratie, sd-fin-verificatie-terugbelnummer-identiteit, sd-fin-herhaalde-klacht-omzetten-naar-probleem]
status: practice
errorcodes: []
source: Autoriteit Persoonsgegevens en servicedesk-kennisbeheerpraktijk | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Goede gebruikershandleidingen met schermafbeeldingen verminderen het aantal terugkerende vragen op de servicedesk. In de praktijk worden screenshots echter vaak snel gemaakt vanuit een live beheerscherm of een eigen mailbox, waardoor ongemerkt e-mailadressen van collega's, klantnamen, ticketnummers, interne servernamen of geopende browsertabbladen op beeld staan. Dit artikel geeft een vaste werkwijze om instructies en screenshots helder én privacyveilig te publiceren.

## Diagnose en oorzaken

| Veelvoorkomend lek in screenshots | Risico (AVG en informatiebeveiliging) | Directe preventieve actie |
| --- | --- | --- |
| Echte inbox, Teams-chat of mappenstructuur zichtbaar op de achtergrond | Onbedoelde openbaarmaking van persoonsgegevens of vertrouwelijke projecten | Maak screenshots uitsluitend met een testaccount of snijd strikt bij tot het dialoogvenster |
| Gevoelige tekst alleen licht vervaagd (*blur*) of met halfdoorzichtige markeerstift bedekt | Vervaagde tekst of markeerstift is vaak deels leesbaar of terug te halen | Dek gevoelige velden altijd af met een 100% ondoorzichtige rechthoek |
| Volledige browserbalk met bladwijzers, URL-parameters of sessietokens in beeld | Lekken van interne URL's, tokens of persoonlijke bladwijzers | Gebruik een schoon gast- of testprofiel en knip de adresbalk weg als die niet nodig is |
| Interne IP-adressen, servernamen of domeinaccounts in beheerschermen | Geeft onnodig inzicht in interne infrastructuur aan een brede doelgroep | Vervang voorbeelden in tekst door fictieve waarden en dek echte hostnamen af |

## Stappenplan

1. **Bereid een schone testomgeving voor:**
   - Gebruik bij voorkeur een standaard testaccount (bijvoorbeeld `testgebruiker@voorbeeld.local`) zonder echte klant- of medewerkergegevens.
   - Sluit onnodige programma's, chatmeldingen (zet `Niet storen` aan in Windows 11) en overbodige browsertabbladen.
2. **Maak gerichte venster- of selectie-opnamen:**
   - Druk in Windows 11 op `Win + Shift + S` om het Knipprogramma te openen.
   - Kies **Rechthoek** of **Venster** in plaats van volledig scherm, zodat taakbalk, klok, meldingen en tweede monitor buiten beeld blijven.
3. **Anonimiseer grondig vóór opslaan:**
   - Controleer elke hoek van de afbeelding op namen, foto's, e-mailadressen, telefoonnummers, dossiernummers, bestandsnamen en URL's.
   - Gebruik een **volledig ondoorzichtige (100% dekking) vorm of balk** om resterende gegevens weg te werken. Gebruik nooit een halfdoorzichtige markeerstift of lichte vervaging.
4. **Houd de opmaak rustig en leesbaar:**
   - Voeg maximaal 1 tot 3 duidelijke genummerde kaders of pijlen per afbeelding toe die direct aansluiten bij de genummerde stappen in de tekst.
   - Sla de afbeelding op als nieuw PNG-bestand (niet als bewerkbaar document met verborgen lagen of bijsnijdhistorie).
5. **Gebruik fictieve voorbeeldgegevens in de begeleidende tekst:**
   - Gebruik neutrale voorbeelden zoals `voornaam.achternaam@voorbeeld.nl` of `afdeling-map` in plaats van echte collega's of klanten.
6. **Laat een collega een 4-ogen-check doen voor publicatie:** Laat een tweede medewerker specifiek controleren op leesbaarheid én achtergebleven gevoelige informatie voordat het artikel live gaat in de Self-Service Portal.

```text safe
=== PRIVACY- EN KWALITEITSCHECKLIST VOOR SCREENSHOTS ===
[ ] Gemaakt met testaccount of volledig ontdaan van echte persoonsgegevens
[ ] Geen echte namen, e-mailadressen, telefoonnummers of profielfoto's in beeld
[ ] Geen geopende Teams-chats, e-mailvoorbeelden of bureaubladiconen zichtbaar
[ ] Geen interne IP-adressen, serienummers, wachtwoorden of tokens zichtbaar
[ ] Eventuele afdekking gedaan met 100% ondoorzichtige balk (geen lichte blur)
[ ] Opgeslagen als platte afbeelding (PNG) zonder verborgen lagen of gevoelige bestandsnaam
[ ] Vier-ogencontrole uitgevoerd door collega voor publicatie in kennisbank
```

## Voorbeeld

Hieronder zie je een voorbeeld van een korte review-notitie bij een nieuw kennisartikel voordat het in de Self-Service Portal wordt gepubliceerd.

```text output
Kennisartikel    : KI-0419 - Gedeelde mailbox toevoegen in de nieuwe Outlook
Auteur           : S. Bakker (Servicedesk 1e lijn)
Reviewer         : T. Hendriks (Kennisbeheer)
Datum review     : 14-12-2026

Bevindingen privacycontrole:
1. Afbeelding 1 (Outlook-instellingen): OK - gemaakt met testaccount, geen
   echte e-mails zichtbaar.
2. Afbeelding 2 (Machtigingen): AANPASSEN - in de linkerzijbalk zijn twee
   echte namen van collega's en een klantprojectmap nog net leesbaar.
3. Tekstuele voorbeelden: OK - gebruikt algemeen adres servicedesk@voorbeeld.nl.

Actie auteur:
- Afbeelding 2 opnieuw uitgesneden tot alleen het dialoogvenster en opgeslagen
  als ki-0419-stap2.png.
Status review    : Goedgekeurd voor publicatie in Self-Service Portal.
```

## Veelvoorkomende fouten

- **Alleen de hoofdtabel afdekken en de randen vergeten:** Juist in venstertitels, broodkruimelpaden (`C:\Users\naam\...`), taakbalken en meldingen rechtsonder staan vaak echte namen.
- **De afbeelding in Word bijsnijden zonder te comprimeren:** Als je een Word-document deelt waarin afbeeldingen alleen zijn bijgesneden maar niet definitief geknipt, kan het verborgen deel van het screenshot door de ontvanger worden teruggehaald.
- **Halfdoorzichtige markeerstift gebruiken op telefoon of in Windows:** Zwarte markeerstift lijkt op het eerste oog dekkend, maar maakt tekst bij contrastverhoging vaak weer leesbaar.
- **Oude screenshots met gevoelige data in de bijlagen laten staan:** Verwijder afgekeurde conceptafbeeldingen direct uit het kennisartikel en uit gedeelde werkmapjes.

## Controle achteraf

Open het gepubliceerde kennisartikel na publicatie één keer vanuit het perspectief van een reguliere gebruiker (op een normaal scherm en ingezoomd op 150%). Controleer of alle stappen kloppen, of pijlen naar de juiste knoppen wijzen en of er nergens onbedoelde namen of interne gegevens zichtbaar zijn. Ontdek je toch een gevoelig gegeven in een al gepubliceerde handleiding? Haal het artikel direct offline, vervang de afbeelding en meld een mogelijk datalek volgens de interne meldprocedure.

---
id: sd-fin-servicedesk-balie-bezoekers-workflow
title: Inloopbalie efficiënt combineren met telefonische wachtrij en ticketregistratie
category: servicedesk
subcategory: Communicatie en proces
description: Combineer spontane baliebezoekers gestructureerd met de telefonische wachtrij en ticketregistratie zonder dat SLA's of registratiekwaliteit in het gedrang komen.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [inloopbalie, walk-in support, balieworkflow, wachtrij, triage, ticketregistratie, telefonie, servicedesk, werkafspraken]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-topdesk-wachtrij-triage-piekdrukte, servicedesk-dienstoverdracht-dagstart-wachtdienst-checklist, sd-fin-ticket-overdracht-vakantie-afwezigheid, ticketkwaliteit-escalatiematrix]
status: practice
errorcodes: []
source: ITIL-servicedeskpraktijk en TOPdesk-balieworkflow | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op locaties met een fysieke IT-inloopbalie (*walk-in support*) lopen medewerkers regelmatig spontaan langs met vragen als "heb je heel even?". Zonder duidelijke werkafspraken leidt dit tot twee problemen: baliebezoekers dringen onbedoeld voor op collega's in de telefonische wachtrij, en snelle oplossingen aan de balie worden niet geregistreerd waardoor werkdruk en terugkerende storingen onzichtbaar blijven. Met een heldere balieworkflow bied je snelle, klantvriendelijke hulp én behoud je grip op telefoon en registratie.

## Diagnose en oorzaken

| Baliesituatie | Knelpunt of risico | Directe triage-actie |
| --- | --- | --- |
| Bezoeker komt langs terwijl medewerker in een telefoongesprek zit | Onrust aan de balie of gehaaste afhandeling van de beller | Maak kort oogcontact en geef een vriendelijk gebaar dat je zo bij de bezoeker bent; rond het telefoongesprek netjes af |
| "Kleine vraag" aan de balie blijkt een complex probleem van 30 minuten | Wachtrij aan de balie en telefoon loopt snel op | Hanteer de 5-minutenregel: registreer het ticket, verzamel diagnose en plan een vervolgmoment of draag over |
| Snelle hulp aan de balie wordt niet in TOPdesk vastgelegd | Servicedeskwerk blijft onzichtbaar in rapportages; herhaalde klachten worden gemist | Registreer ook korte balievragen direct via een snelle registratie met ingang `Balie` |
| Gebruiker komt zonder afspraak voor grote hardware-uitgifte of rechtenaanvraag | Geen voorbereiding of goedkeuring aanwezig; wachttijd voor anderen | Leg het proces vriendelijk uit, maak samen het ticket aan en communiceer de reguliere streeftijd |

## Stappenplan

1. **Verdeel rollen voorafgaand aan de dienst:** Spreek tijdens de dagstart af wie de primaire **balierol** heeft en wie de **telefoon- en wachtrijrol** bewaakt. Wissel bij voorkeur per dagdeel om de belasting eerlijk te verdelen.
2. **Ontvang de bezoeker direct maar beheerst:** Begroet elke bezoeker binnen enkele seconden. Zit je in een gesprek? Geef kort oogcontact zodat de bezoeker weet dat hij gezien is.
3. **Doe een snelle triage met de 5-minutenregel:**
   - **Direct oplosbaar (< 5 minuten):** Bijvoorbeeld een losse kabel, MFA-uitleg, snelle printerkoppeling of wachtwoordhulp (na identiteitscontrole). Los het direct op en registreer het ticket meteen met status `Opgelost`.
   - **Kost meer dan 5 minuten of vereist goedkeuring/hardware:** Maak direct aan de balie een volledig ticket aan, noteer laptop-/assetnummer en foutmelding, deel het meldingsnummer en geef een realistische verwachting voor de afhandeling.
4. **Gebruik het juiste meldingskanaal:** Selecteer in TOPdesk altijd ingang `Balie` (of `Inloop`) zodat later inzichtelijk is hoeveel werk via de balie binnenkomt.
5. **Beheer de wachtrij bij piekdrukte:** Staan er drie of meer bezoekers aan de balie? Vraag kort een collega uit de backoffice om tijdelijk bij te springen voor triage, zodat urgente werkstoppers (bijvoorbeeld een niet-startende laptop vlak voor een presentatie) direct worden herkend.
6. **Respecteer privacy aan de balie:** Laat andere wachtenden op gepaste afstand wachten en bespreek nooit wachtwoorden, personeelszaken of vertrouwelijke schermen hardop.

```text safe
=== WERKAFSPRAAK INLOOPBALIE (5-MINUTENREGEL) ===
1. Rolverdeling : 1 aangewezen baliemedewerker per dagdeel; collega's bewaken telefoon.
2. Ingang       : Elke balievraag registreren in TOPdesk onder ingang "Balie".
3. < 5 minuten  : Direct oplossen aan de balie + ticket direct aanmaken en sluiten.
4. > 5 minuten  : Intake aan de balie (symptoom + asset + contactgegevens), ticket
                  aanmaken, meldingsnummer meegeven en afhandelen volgens SLA-prioriteit.
5. Uitzondering : Acute werkstopper (P1/P2) krijgt voorrang via directe escalatie of
                  leenlaptop volgens de lokale uitgifteprocedure.
```

## Voorbeeld

Hieronder zie je het verschil tussen een snelle balieregistratie en een gestructureerde balie-intake voor een groter probleem.

```text output
--- Voorbeeld A: Snelle balie-oplossing (< 5 min) ---
Meldingsnummer : M2612-0501
Ingang         : Balie
Aanmelder      : K. Brouwer (HR)
Omschrijving   : Laptop maakt geen verbinding met vergaderscherm via USB-C
Actie aan balie: USB-C-poort en adapter getest; verkeerde poort (alleen laden)
                 gebruikt. Aangesloten op Thunderbolt-poort, beeld direct werkend.
Status         : Opgelost en gesloten (behandeltijd: 4 min).

--- Voorbeeld B: Balie-intake (> 5 min, overdracht naar wachtrij) ---
Meldingsnummer : M2612-0504
Ingang         : Balie
Aanmelder      : D. Peters (Projectbeheer)
Object / Asset : LAP-0892
Omschrijving   : Outlook crasht direct na opstarten met foutmelding over OST-bestand
Actie aan balie: Veilige modus getest (fout blijft bestaan). Omdat herstel van
                 profiel > 15 min duurt en er 2 bezoekers wachten, intake afgerond.
Afspraak       : Gebruiker werkt tijdelijk via Outlook on the Web; behandelaar
                 belt vandaag voor 14:00 voor heropbouw profiel.
Status         : In behandeling (Prioriteit P3).
```

## Veelvoorkomende fouten

- **Geen ticket aanmaken voor "snelle vraagjes":** Als 15 korte balievragen per dag ongeregistreerd blijven, lijkt de werkdruk laag terwijl de bezetting in werkelijkheid krap is.
- **Zonder overleg een halfuur met één bezoeker bezig blijven:** De telefonische wachtrij loopt vol en andere baliebezoekers haken gefrustreerd af.
- **Scherm met andere tickets open laten staan richting de balie:** Wachtende bezoekers kunnen onbedoeld namen of meldingen van collega's meelezen.
- **Uitleenapparatuur meegeven zonder registratie:** Leenlaptops, laders of headsets raken snel zoek als uitgifte en verwachte retourdatum niet direct aan het ticket en asset worden gekoppeld.

## Controle achteraf

Controleer aan het einde van je baliedienst of alle papieren notities of losse balievragen daadwerkelijk in TOPdesk zijn geregistreerd, of uitgeleende randapparatuur op naam staat en of eventuele openstaande balie-intakes een duidelijke behandelaar en terugbelafspraak hebben. Evalueer wekelijks met het team de verhouding tussen balie- en telefoonmeldingen om de bezetting tijdens piekuren bij te sturen.
