---
id: sd-proc-eerstelijns-oplosratio-fcr-verhogen
title: First Contact Resolution (FCR) verhogen zonder tickets overhaast af te sluiten
category: servicedesk
subcategory: Communicatie en proces
description: Verhoog het percentage eerstelijns opgeloste meldingen duurzaam door betere intake, kennisgebruik en volledige verificatie zonder schijn-oplossingen.
kind: procedure
platform: TOPdesk / ITSM
difficulty: gemiddeld
tech: [ITIL, TOPdesk, Servicedesk]
tags: [FCR, first contact resolution, eerstelijns oplosratio, ticketkwaliteit, heropeningen, shift-left, kennisbank, ITSM, KPI]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-topdesk-rapportage-first-time-fix-verbeteren, servicedesk-eerste-lijn-triage-vragenlijst-standaard, servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist, sd-proc-warme-versus-koude-overdracht]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

First Contact Resolution (FCR), ook wel eerstelijns oplosratio of First Time Fix genoemd, meet welk deel van de meldingen direct bij het eerste contact definitief wordt opgelost. Een hoge FCR verlaagt de wachttijd voor gebruikers en ontlast de 2e lijn, maar alleen als oplossingen echt standhouden. Dit artikel helpt je om FCR structureel te verbeteren zonder tickets voortijdig te sluiten of heropeningen te veroorzaken.

## Diagnose en oorzaken

Een lage FCR of een schijnbaar hoge FCR met veel heropeningen wijst meestal op procesgaten in de intake, rechten of kennisdeling.

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Tickets worden onnodig naar de 2e lijn doorgezet | 1e lijn mist rechten, werkinstructie of duidelijke afbakening | Analyseer top-10 doorgestuurde onderwerpen voor *shift-left* |
| Hoge FCR op papier, maar veel heropeningen binnen 48 uur | Tickets worden afgesloten na een tijdelijke workaround zonder test | Verplicht verificatie met de gebruiker voor sluiten |
| Medewerkers zoeken lang of vragen collega's steeds hetzelfde | Kennisartikelen ontbreken of zijn slecht vindbaar in de KB | Schrijf of actualiseer direct een standaard werkinstructie |
| Gebruiker belt later terug voor hetzelfde onderliggende probleem | Alleen het symptoom is verholpen, niet de directe oorzaak | Vraag tijdens de intake door naar terugkerende patronen |

## Stappenplan

1. **Gebruik een gestructureerde intake**: stel direct gerichte triagevragen (wat werkt niet, sinds wanneer, welke foutmelding, lokaal of voor meer collega's) zodat je het probleem volledig begrijpt voordat je handelt.
2. **Raadpleeg eerst de kennisbank**: zoek op exacte foutmelding of applicatienaam. Vaak staat een geteste eerstelijns oplossing al gedocumenteerd.
3. **Werk actief mee op afstand**: neem met toestemming het scherm over in plaats van complexe stappen telefonisch uit te leggen, zodat je directe feedback ziet en fouten voorkomt.
4. **Los de kern op in plaats van een snelle pleister**: controleer na het verhelpen van het directe symptoom of bijbehorende zaken (zoals synchronisatie, cache of groepslidmaatschap) ook gezond zijn.
5. **Verifieer samen met de gebruiker**: laat de gebruiker de handeling zelf opnieuw uitvoeren terwijl je nog in de lijn of op afstand meekijkt.
6. **Identificeer shift-left kansen**: merk je dat een terugkerende melding steeds door de 2e lijn met een simpele handeling wordt opgelost, meld dit in het teamoverleg voor een werkinstructie en eventuele rolrechten.

```text safe
=== CHECKLIST FCR-KWALITEIT VOOR SLUITEN ===
1. Oorzaak begrepen?       : [Ja / Nee, symptoom alleen omzeild]
2. Oplossing getest?       : [Ja, gebruiker heeft functie zelf getest]
3. Vervolgrisico gecheckt? : [Ja, geen resterende foutmeldingen of sync-fouten]
4. Kennisbank gebruikt?    : [KB-nummer of 'Nieuw KB-artikel voorgesteld']
5. Akkoord gebruiker?      : [Ja, gebruiker bevestigt dat het weer werkt]
```

## Voorbeeld

Hieronder zie je een melding waarbij de 1e lijn niet alleen het symptoom oplost, maar het ticket volledig en duurzaam bij het eerste contact afrondt.

```text output
Meldingsnummer   : M2612-0418
Aanmelder        : L. Vermeer (Verkoop)
Melding          : Kan geen PDF-bijlagen openen vanuit Outlook op nieuwe laptop.
Triage           : Doet zich voor sinds ingebruikname laptop gisteren. Andere collega's geen last.
Onderzoek        :
- Via schermovername gecontroleerd: .pdf stond gekoppeld aan een verouderde viewer zonder licentie.
- Standaard-app voor .pdf omgezet naar Microsoft Edge / Adobe Acrobat Reader volgens KB-0184.
- Gecontroleerd of ook lokale PDF-bestanden in Verkenner en Teams-bijlagen nu direct openen.
Verificatie      : Gebruiker heeft 2 bijlagen in Outlook en 1 bestand in Teams zelf geopend; werkt direct.
FCR-status       : Opgelost in 1e lijn bij eerste contact (duur: 9 minuten).
```

## Veelvoorkomende fouten

- **Tickets sluiten met "probeer maar opnieuw"**: als de gebruiker niet direct test, leidt dit tot heropeningen en frustratie.
- **Sturen op gemiddelde gespreksduur (AHT) ten koste van FCR**: een gesprek van 3 minuten dat tot een terugbelactie leidt, kost uiteindelijk meer tijd dan 10 minuten grondig oplossen.
- **Geen kennis terugkoppelen van 2e naar 1e lijn**: zonder wekelijkse review van doorgestuurde tickets blijft de eerstelijns oplosratio steken.
- **Nieuwe melding openen in plaats van heropenen om FCR kunstmatig hoog te houden**: dit vervuilt de stuurinformatie en maskeert structurele problemen.

## Controle achteraf

Controleer bij het sluiten of de oplossing duidelijk is vastgelegd in het ticket, inclusief eventueel geraadpleegd KB-nummer. Bespreek tijdens periodieke teamoverleggen niet alleen het FCR-percentage, maar altijd samen met het heropeningspercentage en de klanttevredenheid (CSAT). Alleen die combinatie laat zien of de FCR gezond stijgt.
---
id: sd-proc-warme-versus-koude-overdracht
title: Warme versus koude doorverbinding en escalatie: wanneer bel je vooraf met de 2e lijn?
category: servicedesk
subcategory: Communicatie en proces
description: Kies bewust tussen warme en koude overdracht bij telefonische doorverbinding en ticketescalatie zodat gebruikers hun verhaal niet dubbel hoeven doen.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [ITIL, TOPdesk, Telefonie, Servicedesk]
tags: [warme overdracht, koude overdracht, doorverbinden, escalatie, 2e lijn, intake, ticketoverdracht, telefonie, klantbeleving]
wp: [B1-K1-W1, B1-K1-W2]
related: [ticketkwaliteit-escalatiematrix, telefonische-gespreksvoering-servicedesk, servicedesk-eerste-lijn-triage-vragenlijst-standaard, sd-proc-eerstelijns-oplosratio-fcr-verhogen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een melding buiten de rechten of kennis van de 1e lijn valt, moet je het contact of ticket overdragen aan de 2e lijn of een specialistisch team. Een slechte overdracht zorgt ervoor dat de gebruiker opnieuw alles moet uitleggen en dat de 2e lijn tijd verliest aan basale vragen. Dit artikel beschrijft wanneer je kiest voor een warme overdracht (vooraf bellen en introduceren) en wanneer een koude overdracht via het ITSM-systeem volstaat.

## Diagnose en oorzaken

De juiste overdrachtsvorm hangt af van urgentie, impact, emotie van de gebruiker en de beschikbaarheid van de ontvangende behandelaar.

| Situatie | Aanbevolen overdracht | Reden en directe actie |
| --- | --- | --- |
| P1/P2-storing met hoge urgentie of uitval kritieke dienst | Warme overdracht (telefoon of directe chat + ticket) | Directe opvolging vereist; wacht niet tot iemand de wachtrij ziet |
| Gefrustreerde of VIP-gebruiker na eerdere mislukte pogingen | Warme overdracht | Voorkomt extra frustratie en toont persoonlijk eigenaarschap |
| Complexe melding met veel context of netelige rechtenkwestie | Warme overdracht of korte mondelinge toelichting | Voorkomt misinterpretatie van tekst in het ticket |
| Standaard P3/P4-melding of aanvraag met complete intake | Koude overdracht (via TOPdesk-wachtrij) | Efficiënt zonder de 2e lijn onnodig te onderbreken |

## Stappenplan

1. **Maak het ticket eerst compleet**: vul altijd aanmelder, apparaatnaam, foutmelding, tijdstip, uitgevoerde controles en impact in voordat je overdraagt.
2. **Bepaal warm of koud**: kies voor warm bij hoge urgentie (P1/P2), herhaalde escalaties of emotionele belasting; kies voor koud bij reguliere P3/P4-tickets met heldere documentatie.
3. **Voer een warme telefonische overdracht uit**:
   - Informeer de gebruiker: leg uit waarom je doorverbindt en vraag of je de lijn kort in de wacht mag zetten.
   - Bel de 2e-lijns collega, geef het ticketnummer en vat in maximaal 30 seconden kernachtig samen wat het probleem is en wat je al hebt gecontroleerd.
   - Check of de collega direct kan aannemen. Zo ja: schakel door en introduceer de collega bij naam aan de gebruiker.
   - Kan de collega niet opnemen? Haal de gebruiker direct uit de wacht, leg eerlijk uit dat de 2e lijn in gesprek is en geef een realistische terugbelverwachting.
4. **Voer een koude ticketoverdracht netjes uit**: plaats het ticket in de juiste behandelaarsgroep, stuur de gebruiker een korte update met het ticketnummer en vermeld de verwachte doorlooptijd.

```text safe
=== OVERDRACHTSSCRIPT WARME DOORVERBINDING (30 SECONDEN) ===
1. Ticketnummer   : "Hoi [naam collega], ik heb ticket M2612-0501 voor je."
2. Wie en impact  : "Aan de lijn heb ik [naam gebruiker] van [afdeling]; kan niet bij [applicatie] terwijl [deadline/impact]."
3. Kernprobleem   : "Sinds [tijdstip] verschijnt foutmelding '[exacte tekst]'."
4. Al getest      : "Ik heb al gecontroleerd: [actie 1], [actie 2]. Dit vereist [2e-lijns actie]."
5. Vraag          : "Heb je nu tijd om de beller over te nemen, of zal ik een terugbelverzoek inplannen?"
```

## Voorbeeld

Hieronder zie je een goed gedocumenteerde warme overdracht in het ticketlogboek nadat de 2e lijn telefonisch is bijgepraat.

```text output
Meldingsnummer   : M2612-0501
Status           : Doorgezet naar 2e lijn (Werkplekbeheer)
Overdrachtstype  : Warme overdracht (telefonisch afgestemd met K. Jansen)

Samenvatting voor 2e lijn:
- Gebruiker: P. de Vries (HR), laptop LP-HR-044, werkt op kantoor (Ethernet).
- Probleem : Kan na wachtwoordwijziging geen verbinding meer maken met de financiële netwerkschijf (\\fs02\HR-Loon).
- Al getest:
  1. Netwerkverbinding en DNS naar fs02 gecontroleerd (ping en naamresolutie werken).
  2. Referentiebeheer (Credential Manager) opgeschoond en gebruiker opnieuw laten aanmelden.
  3. Accountstatus in Active Directory gecontroleerd: niet vergrendeld, lid van SG-HR-Loon.
- Vervolg  : Telefonisch warm overgedragen aan K. Jansen; gebruiker doorgeschakeld om 10:14 uur.
```

## Veelvoorkomende fouten

- **Blind doorverbinden zonder vooraankondiging**: de gebruiker komt in een voicemail of bij een verraste collega terecht en moet alles opnieuw vertellen.
- **Overdragen met een leeg of vaag ticket**: "Zie bijlage" of "Werkt niet, graag oppakken" kost de 2e lijn veel uitzoektijd.
- **De gebruiker te lang in de wacht laten staan**: langer dan 60 tot 90 seconden zonder tussentijdse terugkoppeling voelt als vergeten worden.
- **Onnodig warm bellen voor elk P4-ticket**: dit verstoort de focus van 2e-lijns specialisten en verlaagt de gezamenlijke verwerkingssnelheid.

## Controle achteraf

Controleer na elke overdracht of de behandelaarsgroep en status in het ITSM-systeem kloppen en of de gebruiker weet wie het ticket nu in behandeling heeft. Vraag bij herhaalde escalaties aan het eind van de week kort aan de 2e lijn of de aangeleverde informatie volledig was.
---
id: sd-proc-slecht-nieuws-gesprek-nee-verkopen
title: Beleefd en duidelijk 'nee' verkopen bij niet-ondersteunde software of beleidseisen
category: servicedesk
subcategory: Communicatie en proces
description: Communiceer een afwijzing wegens beveiligingsbeleid of niet-ondersteunde software professioneel, zonder defensief te worden en met een constructief alternatief.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicedesk, Communicatie, ITIL]
tags: [slecht nieuws gesprek, nee verkopen, beleid, niet-ondersteunde software, de-escalatie, klantgericht, alternatief, beveiligingsbeleid]
wp: [B1-K1-W1, B1-K1-W3]
related: [servicedesk-de-escaleren-gefrustreerde-beller-gesprekstechniek, telefonische-gespreksvoering-servicedesk, sd-proc-chat-mail-tone-of-voice-tickets, servicedesk-verwachtingsmanagement-onbekende-oplostijd]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op de servicedesk krijg je regelmatig verzoeken die je niet mag of kunt uitvoeren: het installeren van niet-goedgekeurde freeware, lokale beheerdersrechten zonder goedkeuring, of het omzeilen van MFA. Een harde afwijzing zonder uitleg wekt weerstand, terwijl vaag blijven leidt tot eindeloze discussies. Met een gestructureerd slecht-nieuwsgesprek blijf je duidelijk, beleefd en oplossingsgericht.

## Diagnose en oorzaken

Weerstand bij een afwijzing ontstaat zelden alleen door de regel zelf, maar vaak door de manier waarop de boodschap wordt gebracht.

| Reactie van gebruiker | Waarschijnlijke onderliggende behoefte | Directe actie |
| --- | --- | --- |
| "Bij mijn vorige werkgever kon dit gewoon!" | Wil snel door met het werk zonder vertraging | Erken het doel achter de vraag en bied het goedgekeurde alternatief |
| "Ik heb dit vandaag nog nodig voor een klant!" | Tijdsdruk en angst om een deadline te missen | Toon begrip voor de deadline en check of er een snelle goedgekeurde route is |
| "Jullie van IT maken altijd alles moeilijk" | Gevoel niet gehoord te worden door rigide regels | Blijf rustig, verschuil je niet achter "mag niet van beleid", leg het risico kort uit |
| "Dan installeer ik het zelf wel op mijn privé-laptop" | Zoekt een uitweg (*shadow IT*) | Leg rustig het dataveiligheidsrisico uit en bied aan om samen een aanvraag in te dienen |

## Stappenplan

1. **Luister eerst naar het doel achter het verzoek**: vraag kort waarvoor de gebruiker de software of uitzondering nodig heeft. Vaak bestaat er al een goedgekeurde tool binnen de organisatie.
2. **Breng de boodschap direct en vriendelijk**: draai niet om de afwijzing heen, maar begin met erkenning gevolgd door een heldere grens (bijvoorbeeld: "Ik begrijp dat je die bestanden snel wilt bewerken. We kunnen dit pakket helaas niet installeren op bedrijfslaptops.").
3. **Geef kort en begrijpelijk het waarom**: koppel de reden aan veiligheid, stabiliteit of licentiebeheer in plaats van alleen "het is beleid".
4. **Bied direct een alternatief of vervolgroute**:
   - Noem een goedgekeurd alternatief uit de softwarecatalogus.
   - Of leg uit hoe de gebruiker formeel een software- of uitzonderingsaanvraag kan indienen via een change of goedkeurder.
5. **Blijf rustig bij herhaalde druk**: herhaal de boodschap kort en vriendelijk (*broken record*-techniek) zonder in discussie te gaan over de regel zelf.
6. **Leg de afwijzing neutraal vast**: noteer in het ticket wat is aangevraagd, op basis van welke richtlijn het is afgewezen en welk alternatief is aangeboden.

```text safe
=== GESPREKSSTRUCTUUR: HELDER NEE VERKOPEN (4 STAPPEN) ===
1. Erkennen   : "Ik begrijp dat je [doel van gebruiker] snel wilt afronden."
2. Begrenzen  : "We kunnen [gevraagde tool/actie] helaas niet installeren/uitvoeren."
3. Uitleggen  : "De reden is dat [korte uitleg: beveiligingsrisico / geen licentie / geen ondersteuning]."
4. Alternatief: "Wat ik wel direct voor je kan doen is [goedgekeurd alternatief] beschikbaar maken,
                 of ik kan het formele aanvraagproces voor nieuwe software voor je starten."
```

## Voorbeeld

Hieronder staat een voorbeeld van een schriftelijke reactie in een ticket wanneer een gebruiker vraagt om installatie van een niet-goedgekeurde PDF-converter.

```text output
Beste [naam gebruiker],

Bedankt voor je aanvraag om [niet-goedgekeurde tool] op je werkplek te installeren. Ik begrijp dat je snel PDF-bestanden wilt samenvoegen en bewerken voor de rapportage van vandaag.

We kunnen dit programma helaas niet installeren, omdat het niet is goedgekeurd binnen ons beveiligings- en licentiebeleid en we de veiligheid van bestanden daarin niet kunnen garanderen.

Wat ik wel direct voor je kan regelen:
1. Binnen onze organisatie gebruiken we [goedgekeurde PDF-tool] als ondersteund alternatief. Ik kan deze binnen 15 minuten via de Software Center / Bedrijfsportal voor je klaarzetten.
2. Heb je een specifieke functie nodig die dit alternatief niet biedt? Dan kan ik een formele software-aanvraag aanmaken ter beoordeling door Informatiemanagement en Security.

Laat gerust weten of ik het goedgekeurde alternatief direct voor je mag klaarzetten.

Met vriendelijke groet,
[Naam behandelaar] - IT Servicedesk
```

## Veelvoorkomende fouten

- **Je verschuilen achter "dat mag niet van de regels"**: zonder korte, logische uitleg komt dit bureaucratisch en onvriendelijk over.
- **Een uitzondering beloven die je niet mag geven**: dit ondermijnt collega's en vergroot het beveiligingsrisico.
- **Discussie aangaan over nut of noodzaak van het beleid**: als 1e lijn voer je het beleid uit; bezwaren tegen het beleid horen bij de leidinggevende of beleidsverantwoordelijke.
- **Geen alternatief noemen**: alleen "nee" zeggen stuurt gebruikers richting onveilige workarounds zoals privé-accounts of externe websites.

## Controle achteraf

Vraag of het aangeboden alternatief voldoende helpt om door te kunnen werken. Als de gebruiker het oneens blijft met het beleid, escaleer de beleidsdiscussie netjes naar de teamleider servicedesk of informatiemanager en leg dit feitelijk en zonder waardeoordeel vast in het ticket.
---
id: sd-proc-taalbarriere-non-technische-gebruiker
title: Helder en geduldig instrueren zonder vakjargon voor minder digitaal vaardige gebruikers
category: servicedesk
subcategory: Communicatie en proces
description: Begeleid gebruikers met beperkte digitale vaardigheden of een taalbarrière stap voor stap in begrijpelijk Nederlands zonder vakjargon.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Servicedesk, Communicatie, Remote Support]
tags: [jargon, B1-taalniveau, taalbarrière, minder digitaal vaardig, uitleg, telefoon, geduld, klantgericht, toegankelijkheid]
wp: [B1-K1-W1, B1-K1-W3]
related: [telefonische-gespreksvoering-servicedesk, sd-proc-chat-mail-tone-of-voice-tickets, sd-proc-peer-review-kennisartikelen-kwaliteit, servicedesk-eerste-lijn-triage-vragenlijst-standaard]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke medewerker of student kent termen als *cache*, *browser*, *VPN-tunnel* of *taakbalk*. Bovendien spreek je op een servicedesk regelmatig gebruikers voor wie Nederlands de tweede taal is. Door rustig te spreken, visuele aanknopingspunten te gebruiken en vakjargon te vertalen naar alledaagse taal, los je meldingen sneller op en voelt de gebruiker zich serieus genomen.

## Diagnose en oorzaken

Wanneer een gebruiker een instructie niet uitvoert of stilvalt, ligt dat vaak niet aan onwil maar aan onduidelijke terminologie of een te hoog tempo.

| Signaal tijdens contact | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gebruiker klikt op het verkeerde scherm of blijft stil | Vakjargon gebruikt of te veel stappen in één zin | Vertraag het tempo en geef één concrete handeling per keer |
| Gebruiker zegt "ja, gedaan" maar er gebeurt niets | Beleefdheidsreactie bij niet-begrijpen of schaamte | Vraag wat de gebruiker nu op het scherm ziet ("Wat staat er bovenaan?") |
| Misverstanden door taalverschil in tekst of spraak | Lange zinnen, afkortingen of figuurlijk taalgebruik | Gebruik korte zinnen op B1-niveau of schakel over naar gedeeld scherm |
| Gebruiker raakt onzeker of verontschuldigt zich steeds | Angst om iets kapot te maken | Stel gerust: "Geen probleem, we lopen er samen stap voor stap doorheen" |

## Stappenplan

1. **Stem je tempo en toon af**: praat rustig, articuleer duidelijk en voorkom zuchten of haastige onderbrekingen.
2. **Vertaal vakjargon naar zichtbare vormen en plekken**: gebruik herkenbare beschrijvingen in plaats van technische termen.
   - Zeg "het blauw-groene icoontje voor internet (Edge) onderaan je scherm" in plaats van "open je browser".
   - Zeg "het vierkante raampje helemaal linksonder" in plaats van "open het Startmenu".
   - Zeg "je e-mailprogramma" in plaats van "de Outlook-client".
3. **Geef één stap tegelijk**: wacht tot de gebruiker bevestigt wat er op het scherm verschijnt voordat je de volgende stap geeft.
4. **Gebruik de terugvraag-techniek**: vraag niet "Snap je het?", maar vraag "Welke knop zie je nu rechtsboven?". Zo merk je direct of jullie naar hetzelfde scherm kijken.
5. **Schakel bij voorkeur over op meekijken**: als de gebruiker een taalbarrière heeft of moeite heeft met menustructuren, vraag toestemming voor schermdeling en wijs aan of doe voor terwijl je uitlegt.
6. **Stuur korte, genummerde stappen na**: bij een taalbarrière werkt een korte e-mail of chatbericht met genummerde acties en exacte knopnamen veel beter dan alleen telefonische uitleg.

```text safe
=== VERTAALTABEL JARGON NAAR BEGRIJPELIJKE TAAL ===
Vakjargon               -> Begrijpelijk alternatief
--------------------------------------------------------------------------
Browser openen          -> Open het programma voor internet (Edge of Chrome)
Cache legen             -> Tijdelijke internetbestanden opruimen
URL in adresbalk        -> Het webadres helemaal bovenaan in de lange balk typen
Systeemvak / tray       -> De kleine icoontjes helemaal rechtsonder naast de klok
Herstarten / rebooten   -> De computer helemaal opnieuw opstarten via Aan/Uit
Credentials invoeren    -> Je gebruikersnaam en wachtwoord invullen
```

## Voorbeeld

Hieronder zie je het verschil tussen een jargon-zware instructie en een heldere, toegankelijke instructie in een ticketreactie.

```text output
Slecht (te veel jargon):
"Flush je browsercache in Edge, valideer je SSO-sessie en forceer een sync via het OneDrive-icoon in de system tray."

Goed (helder B1-niveau):
"Volg deze 4 korte stappen om opnieuw in te loggen:
1. Sluit alle internetvensters helemaal af.
2. Open internet (Microsoft Edge) opnieuw.
3. Klik rechtsonder op je scherm, naast de tijd, op het kleine blauwe wolkje.
4. Klik op 'Aanmelden' en vul je zakelijke e-mailadres en wachtwoord in.

Lukt een stap niet? Bel ons gerust op [intern nummer], dan kijken we even met je mee."
```

## Veelvoorkomende fouten

- **Luidere stem gebruiken bij een taalbarrière**: harder praten helpt niet; langzamer en met eenvoudigere woorden spreken wel.
- **Meerdere stappen achter elkaar opnoemen**: "Klik op Instellingen, dan Accounts, dan Toegang tot werk of school en klik op Verbinding verbreken" is te veel om te onthouden.
- **Kindertaal of betuttelende toon gebruiken**: eenvoudig Nederlands betekent respectvol en helder, niet kinderachtig.
- **Zelf snel klikken tijdens schermovername zonder uitleg**: de gebruiker leert niets en schrikt van een bewegende muis. Vertel altijd kort wat je doet.

## Controle achteraf

Laat de gebruiker de laatste stap bij voorkeur zelf uitvoeren en vraag vriendelijk of alles nu duidelijk is en werkt. Noteer in het ticket kort eventuele voorkeuren voor communicatie (bijvoorbeeld voorkeur voor Engels of telefonische begeleiding) alleen als dat relevant en volgens privacyregels toegestaan is.
---
id: sd-proc-chat-mail-tone-of-voice-tickets
title: Professionele en empathische tone-of-voice schrijven in ticketreacties en e-mails
category: servicedesk
subcategory: Communicatie en proces
description: Schrijf heldere, empathische en foutloze ticketreacties en e-mails die vertrouwen wekken en misverstanden voorkomen.
kind: template
platform: TOPdesk / ITSM
difficulty: beginner
tech: [TOPdesk, Communicatie, Servicedesk]
tags: [tone of voice, e-mail, ticketreactie, klantcommunicatie, empathie, schrijven, B1-niveau, sjabloon, ITSM]
wp: [B1-K1-W1, B1-K1-W3]
related: [servicedesk-verwachtingsmanagement-onbekende-oplostijd, sd-proc-slecht-nieuws-gesprek-nee-verkopen, sd-proc-taalbarriere-non-technische-gebruiker, servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In geschreven communicatie ontbreken gezichtsuitdrukking en intonatie. Een korte, feitelijke zin zoals "Dit had je zelf kunnen aanvragen" of "Zoals eerder vermeld..." komt op papier al snel geïrriteerd of verwijtend over. Met een consistente, professionele en empathische *tone-of-voice* blijven ticketreacties vriendelijk, duidelijk en actiegericht.

## Diagnose en oorzaken

Veel klachten over servicedeskcommunicatie ontstaan door onbedoeld botte formuleringen of onduidelijke vervolgstappen in e-mails.

| Valkuil in tekst | Effect op de lezer | Betere aanpak |
| --- | --- | --- |
| "Zoals ik gisteren al mailde..." | Komt passief-agressief of verwijtend over | Herhaal de benodigde stap neutraal: "Om verder te kunnen, hebben we nog [X] nodig." |
| "Je hebt het verkeerd ingevuld" | Legt schuld bij de gebruiker | Richt op de oplossing: "Er ontbreekt nog één veld om de aanvraag af te ronden." |
| Alleen: "Is opgelost. Gr. Jan" | Onpersoonlijk en onduidelijk wat er is gedaan | Leg kort uit wat is opgelost en vraag om bevestiging |
| Lange alinea zonder witregels | Gebruiker mist de belangrijkste vraag | Gebruik korte alinea's, opsommingen en maak de actie onderaan duidelijk |

## Stappenplan

1. **Begin met een persoonlijke aanhef en erkenning**: gebruik de naam van de gebruiker en laat bij een vervelende storing kort blijken dat je de impact begrijpt ("Vervelend dat je niet bij je agenda kunt.").
2. **Geef eerst de kernboodschap**: start met de status, de oplossing of de concrete vraag, zodat de gebruiker niet hoeft te zoeken naar de boodschap.
3. **Schrijf actief en positief**: vertel wat je *wel* doet in plaats van wat niet kan. Gebruik "Ik heb dit voor je aangepast" in plaats van "Dit is aangepast geworden".
4. **Maak acties visueel overzichtelijk**: gebruik genummerde stappen of korte opsommingstekens wanneer de gebruiker iets moet doen of aanleveren.
5. **Sluit af met een duidelijke verwachting**: vermeld wie nu aan zet is, wanneer de volgende update volgt of hoe de gebruiker kan reageren als het niet werkt.
6. **Lees één keer na voor verzenden**: controleer op spelfouten, juiste naam van de aanmelder, correcte bijlagen en de toon. Let op: zet interne notities nooit per ongeluk in het externe reactieveld.

```text safe
=== BASISSJABLOON TICKETREACTIE ===
Onderwerp: Update melding [Meldingsnummer] - [Korte omschrijving]

Beste [Voornaam / Achternaam],

Bedankt voor je melding over [onderwerp]. [Korte erkenning bij hinder, bijv. Vervelend dat je hierdoor niet verder kunt.]

[Kernboodschap: wat heb je gedaan, of wat is de huidige status?]

[Indien actie van gebruiker nodig:]
Zou je het volgende voor mij willen controleren of aanleveren?
1. [Concrete vraag of stap 1]
2. [Concrete vraag of stap 2]

[Verwachtingsmanagement: wanneer hoort de gebruiker weer van je, of hoe te reageren bij sluiten.]

Met vriendelijke groet,
[Naam behandelaar]
IT Servicedesk
```

## Voorbeeld

Hieronder staat een complete, empathische en duidelijke ticketreactie voor een lopende melding die naar de 2e lijn gaat.

```text output
Beste Sanne,

Bedankt voor je melding over het vastlopen van Excel bij het openen van de kwartaalrapportage. Vervelend dat dit gebeurt terwijl je de cijfers vandaag wilt afronden.

Ik heb je Excel-invoegtoepassingen en lokale instellingen gecontroleerd, maar de fout blijft optreden bij dit specifieke bestand op de netwerkschijf. Daarom heb ik je melding (M2612-0612) met alle testresultaten doorgezet naar onze collega's van Applicatiebeheer.

Wat je nu kunt verwachten:
- Een specialist van Applicatiebeheer pakt je melding vandaag op.
- Je ontvangt uiterlijk vandaag om 15:00 uur een update of telefoontje.
- Heb je in de tussentijd extra voorbeelden of foutmeldingen? Reageer dan direct op dit bericht.

Met vriendelijke groet,
Tim de Boer
IT Servicedesk
```

## Veelvoorkomende fouten

- **Hoofdletters of meerdere uitroeptekens gebruiken**: "LET OP!! EERST HERSTARTEN!!" komt schreeuwerig over.
- **Interne afkortingen gebruiken richting eindgebruikers**: termen als "AD-sync", "GPO", "SCCM" of "2e lijn Infra" zeggen de gebruiker weinig.
- **Verkeerde knip-en-plak-naam in standaardantwoorden**: een standaardtekst met de naam van de vorige gebruiker schaadt direct het vertrouwen.
- **Geen duidelijke vraag stellen als het ticket op 'Wachten op gebruiker' gaat**: de gebruiker weet dan niet dat er actie van hem of haar wordt verwacht.

## Controle achteraf

Controleer bij het verzenden of het ticket op de juiste status staat (bijvoorbeeld `Wachten op gebruiker` of `Opgelost`) en of de zichtbaarheid van het bericht in TOPdesk klopt (zichtbaar voor aanmelder versus interne notitie). Gebruik periodieke ticket-audits om goede voorbeelden binnen het team te delen.
---
id: sd-proc-wachtrij-prioriteren-ochtendpiek
title: Maandagochtendpiek en wachtrij effectief verwerken met snelle triage en batch-afhandeling
category: servicedesk
subcategory: TOPdesk en ITSM
description: Beheers piekdrukte op maandagochtend door gestructureerde triage, snelle herkenning van grote storingen en gebundelde afhandeling van kleine verzoeken.
kind: procedure
platform: TOPdesk / ITSM
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk]
tags: [ochtendpiek, maandagochtend, wachtrij, triage, prioriteren, batch-afhandeling, piekdrukte, SLA, major incident]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-topdesk-wachtrij-triage-piekdrukte, servicedesk-eerste-lijn-triage-vragenlijst-standaard, servicedesk-verwachtingsmanagement-onbekende-oplostijd, sd-proc-seizoenspiek-onboarding-stagiairs]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op maandagochtend tussen 08:00 en 10:30 uur stapelen meldingen uit het weekend, wachtwoordproblemen en nieuwe storingen zich tegelijk op. Zonder duidelijke regie raakt de wachtrij verstopt, lopen SLA's rood en raken telefoons overbelast. Deze werkwijze helpt je om tijdens piekdrukte rust te houden, kritieke incidenten direct eruit te filteren en repeterende meldingen efficiënt in batches weg te werken.

## Diagnose en oorzaken

Tijdens een piek ontstaat vertraging meestal doordat iedereen willekeurig bovenaan de lijst begint zonder eerst te schiften.

| Situatie in de wachtrij | Risico | Directe actie |
| --- | --- | --- |
| Meerdere meldingen over dezelfde dienst binnen 15 minuten | Onopgemerkte grootschalige storing (*major incident*) | Koppel meldingen aan één hoofdmelding en publiceer direct een storingsbericht |
| Korte wachtwoord- en MFA-verzoeken wachten achter grote uitzoekklussen | Onnodige uitval bij veel gebruikers en extra belverkeer | Wijs één behandelaar aan voor snelle triage en quick wins (< 5 min) |
| Alle medewerkers behandelen tegelijk e-mail en telefoon | Niemand bewaakt de wachtrij of SLA-deadlines | Verdeel rollen in blokken van 1 tot 2 uur (telefoon, triage, opvolging) |
| Complexe P3/P4-verzoeken blijven dagen onderaan liggen | Oude tickets overschrijden SLA terwijl nieuwe steeds voorgaan | Plan na de ochtendpiek een vast blok voor oudste openstaande tickets |

## Stappenplan

1. **Start met een 5-minutenscan (08:00 - 08:05)**: sorteer de nieuwe meldingen uit het weekend eerst op onderwerp en impact, nog voordat je inhoudelijk gaat oplossen.
2. **Filter P1/P2 en patronen eruit**: zie je 3 of meer meldingen met hetzelfde symptoom (bijvoorbeeld VPN, e-mail of ERP)? Markeer dit direct, informeer de coördinator/2e lijn en maak een hoofdmelding aan.
3. **Verdeel de rollen tijdens de piek**:
   - **Triage-regisseur**: classificeert nieuwe portaal- en mailmeldingen, stuurt directe 2e-lijns zaken door en bewaakt patronen.
   - **Telefoonlijn**: vangt bellers op en lost korte eerstelijns vragen direct op.
   - **Batch-behandelaar**: pakt gelijksoortige snelle meldingen (wachtwoordresets, MFA-resets, standaard rechten) achter elkaar op.
4. **Pas de 5-minutenregel toe**: kan een melding in de piek binnen 5 minuten volledig worden opgelost? Direct doen. Kost het diep uitzoekwerk zonder hoge urgentie? Bevestig ontvangst met verwachte reactietijd en parkeer voor het blok na 10:30 uur.
5. **Communiceer proactief bij drukte**: plaats bij een bekende storing een korte banner op de Self-Service Portal of telefonische keuzemelding om herhaalbellers te voorkomen.
6. **Evalueer kort om 10:30 uur**: bekijk de overgebleven wachtrij, herverdeel lopende tickets en schakel terug naar reguliere behandeling.

```text safe
=== PRIORITEITSMATRIX OCHTENDPIEK ===
1. EERST (Direct)     : P1/P2-storingen, afdelingsbrede uitval, vermoedelijke security-incidenten
2. TWEEDE (Quick win) : Geblokkeerde accounts, wachtwoord/MFA-resets (< 5 min oplostijd)
3. DERDE (Batch)      : Gelijksoortige standaardaanvragen (rechten, mailboxen, licenties)
4. VIERDE (Na piek)   : Complexe P3/P4-onderzoeken en niet-urgente wijzigingen
```

## Voorbeeld

Hieronder staat een korte ochtendoverdracht uit de servicedeskchat om 08:15 uur tijdens een drukke maandagochtend.

```text output
[08:15] Dagstart Servicedesk - Wachtrij: 34 nieuwe meldingen
- Patroon gezien: 6 meldingen over traagheid in ERP-portaal sinds 08:00.
  -> Hoofdmelding M2612-0701 aangemaakt, warm gemeld bij Applicatiebeheer. Banner op SSP geplaatst.
- Rolverdeling tot 10:30:
  * Telefoonlijn : Anouk & Bram
  * Triage + SSP : Daan (filtert P1/P2 en koppelt ERP-meldingen aan M2612-0701)
  * Batch-queue  : Lotte (11 wachtwoord/MFA-meldingen + 5 standaard maprechten)
- Doel 10:30: alle quick wins weggewerkt, geen ongelezen meldingen ouder dan 30 min.
```

## Veelvoorkomende fouten

- **Op binnenkomsttijd (FIFO) werken zonder impact te wegen**: een P2-storing die om 08:25 binnenkomt, mag nooit wachten op een P4-printeraanvraag van vrijdagavond.
- **Tijdens de piek 45 minuten vastbijten in één lastige P4-melding**: hierdoor groeit de wachtrij voor alle andere gebruikers exponentieel.
- **Geen hoofdmelding aanmaken bij een gedeelde storing**: vijf medewerkers gaan dan onafhankelijk hetzelfde uitzoeken.
- **Vergeten de rolverdeling na de piek te wisselen**: als dezelfde medewerker de hele dag op telefoon zit, stijgt de werkdruk en daalt de kwaliteit.

## Controle achteraf

Controleer na afloop van de ochtendpiek of alle gekoppelde meldingen aan eventuele hoofdmeldingen een update hebben gekregen en of geen enkel ticket zonder eigenaar of streeftijd is blijven staan. Noteer opvallende oorzaken van de piek (bijvoorbeeld een weekendupdate) voor het wekelijkse teamoverleg.
---
id: sd-proc-vermoeden-datalek-servicedesk-actie
title: Gebruiker stuurt vertrouwelijke mail naar verkeerde ontvanger: servicedesk-acties bij mogelijk datalek
category: servicedesk
subcategory: Communicatie en proces
description: Handel snel, zorgvuldig en volgens AVG-proces wanneer een gebruiker een vertrouwelijke e-mail of bijlage per ongeluk naar een verkeerde ontvanger stuurt.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft 365, AVG, Security, Servicedesk]
tags: [datalek, AVG, verkeerde ontvanger, vertrouwelijke mail, privacy, security incident, FG, meldingsplicht, intake]
wp: [B1-K1-W1, B1-K3-W2]
related: [security-incident-eerste-intake-bewijs, sd-proc-warme-versus-koude-overdracht, servicedesk-eerste-lijn-triage-vragenlijst-standaard, ticketkwaliteit-escalatiematrix]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker belt in paniek: een e-mail met persoonsgegevens, loonstroken of klantinformatie is per ongeluk naar een verkeerd intern of extern e-mailadres gestuurd. Onder de AVG moet een organisatie een mogelijk datalek snel beoordelen en indien nodig binnen 72 uur melden bij de Autoriteit Persoonsgegevens. Als servicedeskmedewerker ben je het eerste aanspreekpunt om de gebruiker gerust te stellen, feiten vast te leggen en het incident direct naar Privacy/Security te escaleren.

## Diagnose en oorzaken

Niet elk verkeerd verzonden bericht heeft dezelfde impact, maar de servicedesk beoordeelt nooit zelfstandig of iets "geen datalek" is — dat doet de Functionaris Gegevensbescherming (FG) of Privacy Officer.

| Situatie | Risiconiveau | Directe servicedesk-actie |
| --- | --- | --- |
| Mail met persoonsgegevens naar verkeerde **externe** ontvanger | Hoog (mogelijk meldplichtig datalek) | Direct registreren als privacy/security-incident en warm escaleren naar FG/Security |
| Mail met bijzondere persoonsgegevens (BSN, medisch, financieel) | Zeer hoog | Meteen telefonisch escaleren naar Security/FG; geen uitstel |
| Mail naar verkeerde **interne** collega zonder bevoegdheid | Gemiddeld tot hoog | Registreren en escaleren; Exchange-beheer kan intern bericht mogelijk intrekken of verwijderen |
| Gebruiker vraagt om "snel de mail terug te halen" | Beperkt effect extern | Eerlijk uitleggen dat extern intrekken (Recall) meestal niet werkt; wel verzoek tot verwijdering laten sturen na overleg |

## Stappenplan

1. **Stel de gebruiker gerust en neem de melding serieus**: voorkom verwijten. Gebruikers moeten zich veilig voelen om fouten direct te melden.
2. **Leg direct de essentiële feiten vast (zonder het lek te vergroten)**:
   - Wie was de afzender en op welk exact tijdstip is de mail verstuurd?
   - Naar welk verkeerd e-mailadres (intern of extern) is het bericht verzonden?
   - Wat voor soort gegevens stonden in de mail of bijlage (bijv. namen, adressen, BSN, salarisgegevens, medische info) en om hoeveel personen gaat het ongeveer?
   - Was de bijlage versleuteld of beveiligd met een wachtwoord?
3. **Stuur de gevoelige bijlage NIET door in het openbare ticket**: voeg nooit het gelekte document toe aan een regulier ticket waar alle behandelaars bij kunnen. Beschrijf alleen het type gegevens en bewaar het origineel in de verzonden items van de gebruiker (of in het afgeschermde privacy-portaal).
4. **Escaleer direct warm naar Security / Privacy Officer / FG**: meld het incident telefonisch of via het afgesproken datalek-kanaal met hoge prioriteit zodat de 72-uursklok direct bewaakt wordt.
5. **Beoordeel technische beperking met 2e lijn (Exchange-beheer)**:
   - Bij een **interne** fout kan Exchange Online Message Recall of een beheeractie door Security/Exchange-beheer soms nog helpen.
   - Bij een **externe** fout werkt Outlook Recall vrijwel nooit. Instrueer de gebruiker (in lijn met het lokale privacybeleid) om de verkeerde ontvanger een korte, beleefde mail te sturen met het verzoek het bericht ongeopend te verwijderen en dit te bevestigen.
6. **Sluit het ticket niet zelfstandig als "opgelost"**: laat de formele afhandeling en beoordeling over aan de Privacy Officer of Security.

```text safe
=== INTAKEFORMULIER VERMOEDEN DATALEK (SERVICEDESK) ===
Classificatie     : Security / Privacy Incident (vertrouwelijk)
Tijdstip melding  : [dd-mm-jjjj uu:mm]
Tijdstip incident : [dd-mm-jjjj uu:mm]
Afzender          : [Naam en e-mailadres medewerker]
Verkeerde ontv.   : [E-mailadres ontvanger - Intern / Extern]
Type gegevens     : [Bijv. NAW, financieel, BSN, HR-dossier - GEEN inhoud kopiëren]
Aantal betrokkenen: [Schatting, bijv. 1 persoon / lijst van 45 klanten]
Beveiliging       : [Bijlage versleuteld / wachtwoordbeveiligd? Ja / Nee]
Directe actie     : [Warm gemeld bij Privacy Officer / Security om uu:mm]
```

## Voorbeeld

Hieronder staat een correcte, afgeschermde intake-registratie zonder zelf persoonsgegevens te lekken in het ticket.

```text output
Meldingsnummer   : SEC2612-0019 (Beperkte zichtbaarheid: Security & Privacy)
Prioriteit       : P2 - Hoog (mogelijk AVG-datalek)
Aanmelder        : M. Koster (HR)
Samenvatting     : Vertrouwelijke HR-bijlage per ongeluk verzonden aan externe ontvanger.

Intakegegevens:
- Tijdstip verzending : 09-12-2026 om 11:04 uur
- Verkeerde ontvanger : externe relatie (vergelijkbare voornaam via Outlook autocomplete)
- Type gegevens       : Arbeidsovereenkomst inclusief NAW-gegevens en salarisindicatie (1 betrokkene)
- Beveiliging         : PDF zonder wachtwoord of versleuteling
- Bestanden           : Niet toegevoegd aan dit ticket; origineel staat in Verzonden items van afzender.

Uitgevoerde acties:
- Om 11:12 uur telefonisch warm overgedragen aan Privacy Officer (R. Visser).
- Gebruiker geadviseerd om in afstemming met Privacy Officer een verwijderverzoek met bevestigingsvraag naar de ontvanger te sturen.
```

## Veelvoorkomende fouten

- **De gevoelige e-mail of bijlage als screenshot of attachment in een standaardticket zetten**: hierdoor verspreid je het datalek intern verder.
- **Zelf besluiten dat het "wel meevalt" en niet escaleren**: alleen de FG of Privacy Officer mag de formele risicobeoordeling doen.
- **De gebruiker beloven dat Outlook 'Bericht intrekken' een externe mail verwijdert**: buiten de eigen Microsoft 365-tenant werkt dit doorgaans niet en kan het zelfs extra aandacht op het bericht vestigen.
- **Wachten tot het eind van de dag met doorgeven**: de wettelijke meldtermijn van 72 uur loopt vanaf het moment dat de organisatie kennis heeft van het lek.

## Controle achteraf

Controleer of de Privacy Officer of het Security-team de ontvangst van de melding heeft bevestigd en of de zichtbaarheid van het ticket is afgeschermd volgens de lokale werkafspraak. Koppel aan de gebruiker terug wie het nu verder oppakt en bedank de gebruiker voor het snelle melden.
---
id: sd-proc-gebruiker-reageert-niet-drie-pogingen
title: Three-strike-regel (3 contactpogingen) netjes toepassen voordat een ticket wordt gesloten
category: servicedesk
subcategory: TOPdesk en ITSM
description: Pas de three-strike-regel consequent, aantoonbaar en klantvriendelijk toe wanneer een gebruiker niet reageert op vragen over een openstaand ticket.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk]
tags: [three-strike, 3 contactpogingen, wachten op gebruiker, ticket sluiten, opvolging, SLA, klantcommunicatie, ITSM]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-proc-chat-mail-tone-of-voice-tickets, servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist, servicedesk-verwachtingsmanagement-onbekende-oplostijd, sd-proc-eerstelijns-oplosratio-fcr-verhogen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Openstaande tickets waarop een gebruiker niet meer reageert, vervuilen de wachtrij en verstoren SLA-rapportages. Tegelijkertijd zorgt een ticket dat zonder waarschuwing wordt gesloten voor irritatie als het probleem nog steeds bestaat. Met de *three-strike-regel* (drie gestructureerde contactpogingen over meerdere dagen en kanalen) sluit je inactieve tickets netjes, transparant en aantoonbaar af.

## Diagnose en oorzaken

Dat een gebruiker niet reageert betekent niet automatisch dat het probleem weg is; vaak speelt bereikbaarheid, verlof of een gemiste melding mee.

| Situatie | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Geen reactie op e-mail uit TOPdesk | Gebruiker werkt op de vloer of e-mail belandt in drukke inbox | Wissel van kanaal bij poging 2 (bijv. bellen of Teams-bericht) |
| Automatische afwezigheidsmelding (Out of Office) | Gebruiker is op vakantie of ziek | Sluit niet direct bij urgent probleem; controleer vervanger of parkeer volgens afspraak |
| Alle drie pogingen op dezelfde dag gedaan | Onvoldoende kans gegeven om te reageren | Spreid pogingen over minimaal 3 verschillende werkdagen |
| Gebruiker reageert pas ná sluiten van het ticket | Ticket al administratief gesloten | Bied in de sluitingsmail altijd een laagdrempelige manier om te heropenen of opnieuw te melden |

## Stappenplan

1. **Zet het ticket op de juiste wachtstatus**: zodra je aanvullende informatie of een test van de gebruiker nodig hebt, zet je de status op `Wachten op gebruiker` (of de lokale wachtstatus) en stel je een duidelijke, concrete vraag.
2. **Poging 1 (Dag 1)**: stuur de oorspronkelijke vraag of terugkoppeling via het voorkeurskanaal (meestal e-mail/portaal) met duidelijke actiepunten.
3. **Poging 2 (Werkdag 3)**: nog geen reactie? Probeer bij voorkeur een ander kanaal (bijvoorbeeld telefonisch of via Teams) en stuur daarna een korte herinnering in het ticket. Noteer datum, tijdstip en kanaal in het logboek.
4. **Poging 3 — Laatste waarschuwing (Werkdag 5)**: stuur een vriendelijk laatste bericht waarin je aangeeft dat je het ticket na nog 2 werkdagen (of volgens lokale SLA-afspraak) administratief zult sluiten als je niets meer hoort.
5. **Administratief sluiten (Werkdag 7)**: geen reactie ontvangen? Sluit het ticket met een duidelijke sluitingscode (bijv. `Gesloten - geen reactie gebruiker`) en vermeld in het slotbericht dat de gebruiker altijd opnieuw contact mag opnemen als het probleem nog speelt.

```text safe
=== OVERZICHT THREE-STRIKE-SCHEMA (STANDAARD P3/P4) ===
Poging 1 (Dag 1) : Vraag/oplossing verstuurd via ticketmail. Status: Wachten op gebruiker.
Poging 2 (Dag 3) : Telefonische poging (geen gehoor) + vriendelijke herinnering via mail/Teams.
Poging 3 (Dag 5) : Laatste herinnering met duidelijke aankondiging van sluitdatum (Dag 7).
Sluiting (Dag 7) : Ticket administratief sluiten + uitleg hoe gebruiker kan reageren bij vervolg.
```

## Voorbeeld

Hieronder zie je een voorbeeld van de derde contactpoging en het bijbehorende logboek in een ticket.

```text output
Logboek M2612-0814:
- 02-12-2026 09:30 (Poging 1 - E-mail)   : Gevraagd om screenshot van foutmelding in CRM. Status: Wachten op gebruiker.
- 04-12-2026 14:15 (Poging 2 - Telefoon) : Gebeld op werknummer, geen gehoor. Korte herinnering via Teams en ticketmail gestuurd.
- 08-12-2026 10:00 (Poging 3 - E-mail)   : Laatste herinnering verstuurd:

"Beste Mark,

Ik heb nog geen reactie mogen ontvangen op mijn eerdere berichten over melding M2612-0814 (foutmelding in CRM). Ik hoop dat het probleem inmiddels is opgelost!

Mocht je nog hulp nodig hebben, stuur dan gerust een korte reactie of bel ons op [nummer]. Als ik voor donderdag 10 december 12:00 uur niets hoor, sluit ik deze melding voorlopig af. Uiteraard kun je daarna altijd weer contact opnemen als het probleem terugkomt.

Met vriendelijke groet,
Sara - IT Servicedesk"
```

## Veelvoorkomende fouten

- **Drie e-mails sturen binnen 24 uur**: dit voldoet niet aan een redelijke reactietermijn en wekt ergernis.
- **Alleen mailen terwijl de gebruiker juist een e-mailstoring meldde**: controleer altijd eerst of het gebruikte kanaal voor deze gebruiker werkt.
- **Verwijtend sluiten**: zinnen als "Omdat je niet reageert sluiten we je ticket" zijn onnodig scherp; houd de toon altijd behulpzaam.
- **Three-strike toepassen op een P1/P2-storing**: bij hoge prioriteit bel je actief door of schakel je de leidinggevende in, in plaats van een ticket stil te laten verlopen.

## Controle achteraf

Controleer bij het administratief sluiten of alle drie de pogingen met datum, tijd en kanaal in het ticket staan vastgelegd. Gebruik de juiste afsluitcode zodat rapportages onderscheid kunnen maken tussen inhoudelijk opgeloste meldingen en sluitingen wegens geen reactie.
---
id: sd-proc-seizoenspiek-onboarding-stagiairs
title: Grote groepen nieuwe medewerkers of studenten tegelijk onboarden met een servicedesk-draaiboek
category: servicedesk
subcategory: Communicatie en proces
description: Bereid grote instroompieken van stagiairs, studenten of nieuwe medewerkers voor met een gestructureerd draaiboek voor accounts, hardware en uitgifte.
kind: procedure
platform: TOPdesk / ITSM
difficulty: gemiddeld
tech: [TOPdesk, Microsoft 365, Active Directory, Servicedesk]
tags: [onboarding, seizoenspiek, stagiairs, studenten, bulk-aanvraag, draaiboek, uitgifte, accounts, MFA, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-proc-wachtrij-prioriteren-ochtendpiek, servicedesk-topdesk-wachtrij-triage-piekdrukte, sd-proc-taalbarriere-non-technische-gebruiker, servicedesk-eerste-lijn-triage-vragenlijst-standaard]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Rond februari en september (of bij grote projecten) starten vaak tientallen stagiairs, studenten of nieuwe medewerkers op dezelfde dag. Zonder voorbereiding leidt dit tot een golf aan losse tickets over ontbrekende accounts, niet-werkende MFA, verkeerde rechten en wachttijden aan de balie. Met een vast onboarding-draaiboek verwerk je grote instroompieken beheerst en geef je nieuwe collega's een goede eerste indruk.

## Diagnose en oorzaken

De meeste knelpunten bij bulk-onboarding ontstaan weken voor de startdatum door te late of onvolledige aanlevering vanuit HR of de opleiding.

| Knelpunt op startdag | Waarschijnlijke oorzaak | Preventieve actie |
| --- | --- | --- |
| Account bestaat nog niet op dag 1 | HR-gegevens te laat of met spelfouten aangeleverd | Spreek harde aanleverdeadline af (minimaal 10 werkdagen vooraf) |
| Lange rij aan de balie voor MFA en eerste login | Individuele uitleg voor elke starter los | Organiseer een korte klassikale of groepsgewijze start-uitleg met stappenkaart |
| Ontbrekende licenties of groepsrechten | Geen gebruik gemaakt van rolprofielen of referentiegebruiker | Werk met vaste functieprofielen en controleer licentievoorraad vooraf |
| Hardware niet op tijd klaar of onvolledig | Laptops pas op het laatste moment besteld of ingericht | Reserveer voorraad 3 weken vooraf en test een steekproef via Autopilot/imaging |

## Stappenplan

1. **T-3 weken — Capaciteit en voorraad checken**: vraag bij HR of de opleiding de verwachte aantallen op, controleer de voorraad laptops, headsets en licenties (Microsoft 365) en plan extra bezetting op de servicedesk voor de startweek.
2. **T-2 weken — Bulklijst valideren**: ontvang de instroomlijst in een vast format (voornaam, achternaam, startdatum, afdeling, manager, rolprofiel). Controleer op dubbele namen, ontbrekende einddatums (belangrijk bij stagiairs) en goedkeuring.
3. **T-1 week — Accounts, rechten en hardware voorbereiden**:
   - Maak accounts en groepslidmaatschappen in batch aan (via IAM-koppeling of gecontroleerde import).
   - Registreer uitgegeven assets direct in de CMDB op naam of batch.
   - Test met één testaccount of inloggen, e-mail, Wi-Fi en kernsystemen werken.
4. **T-2 dagen — Communicatie en uitgifte plannen**: stuur de managers of begeleiders een kort overzicht met uitgiftetijden, tijdelijke inlogprocedure en een duidelijke quickstart-gids op B1-niveau.
5. **Startdag (Dag 0) — Gestructureerde uitgifte en vloerondersteuning**:
   - Werk met tijdsloten per groep (bijv. 10 personen per half uur) in plaats van iedereen om 09:00 uur tegelijk.
   - Laat starters direct ter plekke het eerste wachtwoord wijzigen en MFA instellen terwijl een servicedeskmedewerker rondloopt.
6. **Dag +3 — Nazorg en evaluatie**: controleer openstaande onboarding-tickets, ruim niet-opgehaalde hardware op en noteer verbeterpunten voor de volgende instroomronde.

```text safe
=== ONBOARDING-DRAAIBOEK CHECKLIST (BULKINSTROOM) ===
[ ] T-3 wk : Aantallen opgevraagd bij HR; hardware- en licentievoorraad gecheckt
[ ] T-2 wk : Instroomlijst gecontroleerd op naam, start-/einddatum en rolprofiel
[ ] T-1 wk : Accounts, groepen, licenties en laptops ingericht en getest
[ ] T-2 dg : Tijdsloten en quickstart-gids gedeeld met begeleiders/managers
[ ] Dag 0  : Uitgifte met ondertekening bruikleen + directe MFA- en Wi-Fi-check
[ ] Dag +3 : Openstaande nazorgtickets opgelost en draaiboek geëvalueerd
```

## Voorbeeld

Hieronder zie je een voorbeeld van een gebundelde registratie in TOPdesk voor een instroomgroep van 18 stagiairs.

```text output
Hoofdmelding     : M2612-0902 (Project/Batch: Instroom stagiairs februari)
Aanvrager        : HR-administratie
Aantal starters  : 18 (startdatum 01-02-2027, einddatum 30-06-2027)
Status           : Voorbereiding afgerond

Samenvatting:
- Accounts       : 18 accounts aangemaakt met automatische einddatum 30-06-2027.
- Licenties      : 18x Microsoft 365-licentie toegewezen; voorraad gecontroleerd.
- Hardware       : 18 laptops ingericht en gekoppeld in CMDB (LP-STG-01 t/m LP-STG-18).
- Uitgifte       : Gepland op 01-02-2027 in 2 groepen (09:30 en 10:30, zaal B1.04) met 2 servicedeskmedewerkers.
- Documentatie   : Quickstart-kaart 'Eerste keer inloggen & MFA' (KB-0211) geprint en digitaal klaargezet.
```

## Veelvoorkomende fouten

- **Geen einddatum instellen bij tijdelijke stagiairs of studenten**: dit veroorzaakt onnodige licentiekosten en beveiligingsrisico's na vertrek.
- **Tijdelijke wachtwoorden onveilig in één Excel-bestand rondmailen**: deel initiële inloggegevens altijd veilig (bijvoorbeeld via een eenmalige TAP-code, sms of persoonlijk op vertoon van legitimatie).
- **Alle starters tegelijk naar de reguliere servicedeskbalie sturen**: dit blokkeert de normale storingsafhandeling voor de rest van de organisatie.
- **Geen bruikleenregistratie bij uitgifte**: zonder koppeling in de CMDB en handtekening is hardware bij vertrek lastig terug te vinden.

## Controle achteraf

Controleer aan het eind van de eerste week of elke nieuwe medewerker of stagiair succesvol heeft ingelogd, of MFA actief is en of alle uitgegeven assets in de CMDB op naam staan. Evalueer het draaiboek kort met HR en werk de aanlevertermijnen en quickstart-gids bij voor de volgende seizoenspiek.
---
id: sd-proc-peer-review-kennisartikelen-kwaliteit
title: Kennisartikelen onderling reviewen op vindbaarheid, actuele screenshots en B1-taalniveau
category: servicedesk
subcategory: Communicatie en proces
description: Borg de kwaliteit van de servicedesk-kennisbank met een vaste peer-review op vindbaarheid, technische juistheid, privacy en begrijpelijke taal.
kind: procedure
platform: TOPdesk / ITSM
difficulty: beginner
tech: [TOPdesk, Kennisbeheer, ITIL, Servicedesk]
tags: [peer review, kennisbank, kennisartikel, KCS, B1-taalniveau, vindbaarheid, screenshots, kwaliteitscontrole, documentatie]
wp: [B1-K1-W2, B1-K1-W3]
related: [kennisartikel-schrijven-kb, sd-proc-taalbarriere-non-technische-gebruiker, servicedesk-ticket-audit-kwaliteitsbeoordeling-checklist, sd-proc-eerstelijns-oplosratio-fcr-verhogen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kennisbank werkt alleen als collega's en eindgebruikers de artikelen snel vinden en blind kunnen vertrouwen op de stappen. Verouderde schermafbeeldingen, vergeten foutmeldingen of lastig vakjargon zorgen ervoor dat kennisartikelen worden overgeslagen. Met een korte, vaste peer-review controleer je elkaars conceptartikelen voordat ze gepubliceerd worden (en bij periodieke herziening).

## Diagnose en oorzaken

Veel kennisartikelen worden goed bedoeld geschreven, maar falen in de praktijk op vindbaarheid, actualiteit of doelgroepgerichtheid.

| Kwaliteitsprobleem in KB-artikel | Gevolg op de servicedesk | Directe review-actie |
| --- | --- | --- |
| Titel bevat alleen interne productnaam, niet het symptoom | Collega's en gebruikers vinden het artikel niet via de zoekbalk | Hershrijf titel met herkenbaar symptoom én applicatienaam |
| Screenshots tonen oude menustructuur of echte namen/mailadressen | Verwarring bij uitvoering of intern privacyrisico | Vervang verouderde beelden en maak persoonsgegevens onleesbaar |
| Artikel mengt eindgebruikersuitleg met interne 2e-lijns acties | Gebruiker raakt in de war of ziet interne servernamen | Splits publieke uitleg (SSP) en interne behandelaarsnotities strikt |
| Stappen zijn niet zelf getest door de reviewer | Ontbrekende tussenstap of verouderde knopnaam blijft onopgemerkt | Loop het stappenplan zelf kort door op een testwerkplek of controleer de UI |

## Stappenplan

1. **Controleer doelgroep en zichtbaarheid**: is het artikel bedoeld voor eindgebruikers (Self-Service Portal) of alleen voor IT-behandelaars? Controleer of interne servernamen, IP-adressen en beheerderspaden uit publieke artikelen zijn verwijderd.
2. **Toets de vindbaarheid**:
   - Bevat de titel duidelijke zoekwoorden zoals de gebruiker ze intypt?
   - Staan letterlijke foutmeldingen en veelgebruikte synoniemen in de tekst of trefwoorden?
3. **Controleer taalgebruik op B1-niveau (vooral bij eindgebruikersartikelen)**:
   - Korte, actieve zinnen met één handeling per stap.
   - Geen onverklaard vakjargon of interne afkortingen.
   - Consistente benaming van knoppen en menu's (exact zoals op het scherm).
4. **Beoordeel screenshots en voorbeelden**:
   - Zijn afbeeldingen scherp, bijgesneden op het relevante deel en actueel voor de huidige softwareversie?
   - Zijn echte namen, e-mailadressen, telefoonnummers en wachtwoorden volledig verwijderd of onherkenbaar gemaakt?
5. **Verifieer technische juistheid en actualiteit**: kloppen alle stappen, commando's en vervolgacties? Staat er een eigenaar en een herzieningsdatum (bijv. over 6 of 12 maanden) bij het artikel?
6. **Geef constructieve feedback en keur goed**: benoem concreet wat goed is en welke 2 of 3 punten nog aangepast moeten worden voordat het artikel op `Gepubliceerd` gaat.

```text safe
=== PEER-REVIEW CHECKLIST KENNISARTIKEL ===
1. Vindbaarheid : [ ] Titel bevat symptoom + applicatie  [ ] Foutmelding/synoniemen aanwezig
2. Doelgroep    : [ ] Publiek/intern juist ingesteld     [ ] Geen interne details in SSP-tekst
3. Taalniveau   : [ ] Actieve zinnen (B1)                [ ] Genummerde stappen, 1 actie per stap
4. Screenshots  : [ ] Actuele interface                  [ ] Geen echte persoonsgegevens zichtbaar
5. Techniek     : [ ] Stappen gecontroleerd/getest       [ ] Escalatie- of vervolgstap benoemd
6. Beheer       : [ ] Eigenaar en reviewdatum ingevuld   [ ] Geen dubbele KB over zelfde onderwerp
```

## Voorbeeld

Hieronder staat een realistische peer-reviewnotitie bij een conceptartikel voor de Self-Service Portal.

```text output
Peer-review : KB-0342 (Concept: "VPN-client instellen thuiswerken")
Auteur      : J. Vermeulen
Reviewer    : E. Bakker
Datum       : 09-12-2026

Beoordeling:
+ Heldere opbouw en goede genummerde stappen.
+ Technisch juist getest op Windows 11.

Verbeterpunten voor publicatie:
1. Vindbaarheid: Voeg in de titel of inleiding ook "thuis inloggen" en "verbinden met bedrijfsnetwerk" toe.
2. Privacy in screenshot 2: Rechtsonder in de afbeelding is nog een echt e-mailadres zichtbaar; graag zwart maken of vervangen door voorbeeld@bedrijf.nl.
3. Jargon: Vervang in stap 4 "authenticeer via MFA-token" door "keur de melding goed in de Microsoft Authenticator-app op je telefoon".
4. Reviewdatum: Zet herzieningsdatum op 09-12-2027.

Status: Terug naar auteur voor kleine aanpassing; daarna akkoord voor publicatie.
```

## Veelvoorkomende fouten

- **Alleen op spelfouten letten en de inhoud niet toetsen**: een foutloos geschreven artikel met een verouderde stap helpt niemand.
- **Te kritisch of persoonlijk formuleren tijdens de review**: geef feedback op de tekst, niet op de collega, zodat kennisdelen leuk en laagdrempelig blijft.
- **Screenshots overal toevoegen waar tekst volstaat**: te veel afbeeldingen maken een artikel onderhoudsgevoelig bij elke kleine interface-update.
- **Geen herzieningsdatum instellen**: zonder periodieke review veroudert een kennisbank binnen een jaar en verliezen collega's het vertrouwen erin.

## Controle achteraf

Na verwerking van de feedback zet je het artikel op `Gepubliceerd` en test je één keer met de zoekfunctie van de kennisbank of het artikel in de top 3 zoekresultaten verschijnt bij een realistische zoekopdracht. Koppel het artikel direct aan relevante openstaande of recente tickets zodat het gebruik meetbaar wordt.
