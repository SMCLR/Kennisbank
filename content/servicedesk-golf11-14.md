---
id: sd-teams-prive-gedeelde-kanalen-zichtbaarheid
title: Privé- en gedeelde kanalen in Teams: waarom een collega een kanaal niet ziet
category: servicedesk
subcategory: Microsoft Teams
description: Verschil tussen standaard-, privé- en gedeelde kanalen en hoe lidmaatschap werkt.
kind: troubleshooting
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, PowerShell]
tags: [teams, privekanaal, gedeeld-kanaal, lidmaatschap, zichtbaarheid]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat een kanaal ontbreekt, terwijl een collega het wel ziet. Meestal gaat het om een privé- of gedeeld kanaal. Met dit overzicht bepaal je snel of het gedrag klopt of dat lidmaatschap moet worden aangepast.

## Soorten kanalen

| Type | Wie ziet het | Bestanden |
| --- | --- | --- |
| Standaard | Alle leden van het team | Map in de SharePoint-site van het team |
| Privé | Alleen leden die expliciet aan het kanaal zijn toegevoegd | Eigen SharePoint-site |
| Gedeeld | Leden van het kanaal, ook mensen buiten het team of de organisatie | Eigen SharePoint-site |

Een privékanaal kan alleen mensen bevatten die al lid van het team zijn. Bij een gedeeld kanaal is dat niet nodig.

## Stappen

1. Vraag in welk team de gebruiker zoekt en of hij lid is van dat team.
2. Controleer of het kanaal een slotje (privé) of gedeeld-pictogram heeft. Zo ja, dan is lidmaatschap van het kanaal zelf nodig.
3. Vraag een eigenaar van het kanaal om de gebruiker toe te voegen via de kanaalinstellingen, onderdeel Leden beheren.
4. Is de eigenaar vertrokken, dan kan een teameigenaar of beheerder helpen. Een beheerder bekijkt de kanalen en leden met PowerShell (module MicrosoftTeams).

```powershell safe
Connect-MicrosoftTeams
Get-TeamChannel -GroupId <team-id> -MembershipType Private
Get-TeamChannelUser -GroupId <team-id> -DisplayName "<kanaalnaam>"
```

5. Laat de gebruiker Teams opnieuw starten. Het kanaal kan enkele minuten na het toevoegen verschijnen.

## Veelvoorkomende fouten

- Een teamlid aan het team toevoegen en verwachten dat hij ook privékanalen ziet. Dat gebeurt niet automatisch.
- Een extern persoon als gast aan een privékanaal willen toevoegen: gebruik hiervoor een gedeeld kanaal.
- Het kanaal verwijderen om het opnieuw te maken. Hierdoor gaan de bestanden van de kanaalsite verloren.

## Controle achteraf

- De gebruiker ziet het kanaal in de lijst van het team.
- Hij kan een bericht plaatsen en de bestanden van het kanaal openen.
- In het ticket staat wie het lidmaatschap heeft goedgekeurd.

---
id: sd-loop-componenten-toegang
title: Loop-componenten in Teams en Outlook: werking en toegangsproblemen
category: servicedesk
subcategory: Microsoft 365
description: Wat Loop-componenten zijn, waar ze worden opgeslagen en waarom ontvangers soms geen toegang hebben.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Loop, Microsoft Teams, Outlook, OneDrive]
tags: [loop, componenten, teams, outlook, delen, onedrive]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Loop-component is een stukje inhoud, zoals een tabel, takenlijst of alinea, dat je in een chat of e-mail plakt en dat bij alle ontvangers live meebeweegt. Gebruikers melden vaak dat een component niet opent of niet bewerkbaar is. Dit artikel helpt je de oorzaak te vinden.

## Hoe het werkt

Een component is geen bijlage maar een los bestand met een eigen deellink. Het bestand staat in de opslag van de maker: in OneDrive bij een chat of e-mail, of in de SharePoint-site van het team bij een kanaalbericht. De ontvangers krijgen rechten via die link.

| Situatie | Mogelijke oorzaak |
| --- | --- |
| Ontvanger ziet alleen een melding over toegang | Link geeft rechten aan een beperkte groep, ontvanger zit er niet in |
| Component is niet te bewerken | Alleen leesrechten, of de ontvanger heeft geen licentie voor de dienst |
| Component verdwijnt na vertrek van de maker | OneDrive van de maker is verwijderd |
| Optie ontbreekt in Teams of Outlook | Loop staat uit via beleid van de beheerder |

## Stappen

1. Vraag wie de component heeft gemaakt en waar deze is geplaatst (chat, kanaal of e-mail).
2. Laat de maker de component aanklikken en de deelinstellingen bekijken. Kies zo nodig een bereik dat de ontvanger omvat.
3. Controleer of de ontvanger is aangemeld met het werkaccount dat in de uitnodiging staat.
4. Bij externe ontvangers: controleer met de beheerder of extern delen voor OneDrive of de site is toegestaan.
5. Ontbreekt de optie volledig, leg dan de melding bij de beheerder neer. Loop wordt centraal in- of uitgeschakeld.

## Veelvoorkomende fouten

- Aannemen dat de component een gewone bijlage is die altijd blijft werken.
- De component in een e-mail doorsturen naar iemand buiten de organisatie en verwachten dat die kan bewerken.

## Controle achteraf

- De ontvanger opent de component zonder toegangsmelding.
- Een wijziging van de maker is direct zichtbaar bij de ontvanger.
- Het ticket vermeldt het gekozen deelbereik.

---
id: sd-teams-chatbestanden-onedrive-afzender
title: Bestanden in een Teams-chat: opslag in de OneDrive van de afzender en toegang
category: servicedesk
subcategory: Microsoft Teams
description: Waar chatbijlagen staan en wat er gebeurt met toegang als de afzender vertrekt.
kind: concept
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, OneDrive]
tags: [teams, chat, bestanden, onedrive, afzender, offboarding]
wp: [B1-K1-W1, B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bestanden die je in een gewone chat (1-op-1 of groepschat) deelt, staan niet in Teams zelf. Ze worden opgeslagen in de OneDrive van de afzender en gedeeld met de deelnemers van de chat. Dat verklaart veel meldingen over verdwenen of ontoegankelijke bestanden.

## Opslag per soort gesprek

| Waar gedeeld | Opslaglocatie |
| --- | --- |
| Chat tussen personen | OneDrive van de afzender, in een map voor Teams-chatbestanden |
| Kanaalbericht | SharePoint-site van het team |
| Vergaderchat | OneDrive van degene die het bestand deelt |

## Stappen bij een melding

1. Vraag wie het bestand heeft gedeeld en of die persoon nog een actief account heeft.
2. Laat de afzender in OneDrive het bestand zoeken en de deelinstellingen bekijken. Controleer of de ontvanger in de lijst staat.
3. Is de chat uitgebreid met nieuwe deelnemers, dan krijgen zij niet automatisch toegang tot oudere bestanden. De afzender moet het bestand opnieuw delen.
4. Is de afzender vertrokken, dan hangt het resultaat af van het beleid voor het verwijderen van OneDrive. De beheerder bepaalt hoe lang de OneDrive na het verwijderen van het account bewaard blijft en wie er toegang toe krijgt, bijvoorbeeld de leidinggevende.
5. Vraag de beheerder om de gegevens uit de OneDrive van de vertrokken medewerker te herstellen zolang deze nog bestaat.

## Advies aan gebruikers

- Deel bestanden die langer nodig zijn via een teamkanaal of een SharePoint-bibliotheek, niet via een persoonlijke chat.
- Stuur geen onmisbare documenten alleen als chatbijlage.

## Veelvoorkomende fouten

- Het bestand zoeken in het tabblad Bestanden van het team terwijl het in een persoonlijke chat is gedeeld.
- Pas na het verwijderen van het account ontdekken dat de OneDrive al is opgeruimd.

## Controle achteraf

- De ontvanger kan het bestand openen.
- Bij een vertrekkende medewerker staat in de offboardingchecklist een stap voor het overdragen van gedeelde OneDrive-bestanden.

---
id: sd-teams-aanwezigheidsrapport
title: Aanwezigheidsrapport van een Teams-vergadering downloaden en uitleggen
category: servicedesk
subcategory: Microsoft Teams
description: Waar de organisator het rapport vindt en waarom het soms niet beschikbaar is.
kind: procedure
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams]
tags: [teams, vergadering, aanwezigheid, rapport, organisator]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een organisator wil weten wie een vergadering heeft bijgewoond, bijvoorbeeld voor een cursus of overleg met aanwezigheidsplicht. Het aanwezigheidsrapport geeft dit overzicht. Dit artikel laat zien hoe je het vindt en waarom het soms ontbreekt.

## Stappen

1. Open in Teams de vergadering in de agenda of de vergaderchat.
2. Open het tabblad of onderdeel met de aanwezigheidsgegevens (Aanwezigheid of Details).
3. Kies Downloaden. Het rapport wordt als CSV-bestand opgeslagen en opent in Excel.
4. Tijdens de vergadering kan de organisator de lijst met deelnemers ook bekijken en vanuit het deelnemersvenster downloaden.

## Wat staat erin

| Kolom | Betekenis |
| --- | --- |
| Naam en e-mailadres | Wie er meedeed |
| Tijd van deelname en vertrek | Eerste en laatste moment van aanwezigheid |
| Duur | Totale tijd in de vergadering |
| Rol | Organisator, presentator of deelnemer |

Wie meerdere keren opnieuw inbelt, kan op meerdere regels staan. Tel de duur dan bij elkaar op.

## Als het rapport ontbreekt

| Oorzaak | Oplossing |
| --- | --- |
| Gebruiker is geen organisator | Alleen organisator en medeorganisatoren hebben toegang |
| Vergadering is nog niet afgelopen | Wacht tot het einde en controleer opnieuw |
| Optie staat uit in de vergaderopties | Organisator zet de optie voor het aanwezigheidsrapport aan vóór de vergadering |
| Beleid van de beheerder blokkeert het rapport | Beheerder past het vergaderbeleid aan |

## Veelvoorkomende fouten

- Het rapport als bewijs van aandacht gebruiken: het toont alleen verbinding, niet activiteit.
- Het rapport met persoonsgegevens ongeremd delen. Houd rekening met de privacyregels van de organisatie.

## Controle achteraf

- Het CSV-bestand bevat alle verwachte deelnemers.
- De organisator weet dat de optie voor een volgende vergadering vooraf aan moet staan.

---
id: sd-teams-whiteboard-vergadering
title: Microsoft Whiteboard in een Teams-vergadering: delen, opslaan en terugvinden
category: servicedesk
subcategory: Microsoft Teams
description: Hoe een whiteboard wordt gestart, waar het wordt bewaard en wie erbij kan.
kind: procedure
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams, Microsoft Whiteboard]
tags: [teams, whiteboard, vergadering, delen, samenwerken]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een whiteboard is een digitaal tekenvlak waar deelnemers samen op schrijven, tekenen en plakbriefjes plaatsen. Gebruikers vragen vaak hoe ze het starten en waar het na afloop is gebleven.

## Stappen om te starten

1. Kies in de vergaderbediening Delen (of Share).
2. Kies in het gedeelte voor Whiteboard de optie Microsoft Whiteboard.
3. Deelnemers kunnen na enkele seconden meetekenen. Ze hebben hiervoor een client nodig die Whiteboard ondersteunt.

## Terugvinden achteraf

| Wat | Waar |
| --- | --- |
| Het whiteboard van de vergadering | In de vergaderchat, als tabblad Whiteboard |
| Het whiteboard in de app | Microsoft Whiteboard-app, onder de eigen borden van degene die het heeft gestart |
| Een kopie als afbeelding | Via de exportoptie in Whiteboard |

De inhoud wordt opgeslagen in de cloud van Microsoft 365. Het bord is gekoppeld aan degene die het gestart heeft en aan de vergadering. Laat belangrijke borden daarom exporteren of bewaren op een gedeelde locatie.

## Problemen en oorzaken

- Optie Whiteboard ontbreekt: de beheerder heeft Whiteboard uitgeschakeld, of de gebruiker gebruikt een oudere client.
- Deelnemer kan alleen kijken: de vergaderopties of de deelnemersrol beperken het bewerken. De organisator past de opties aan.
- Externe deelnemer ziet het bord niet: voor gasten en anonieme deelnemers gelden eigen beleidsregels in de tenant.
- Bord is weg na de vergadering: kijk eerst in het tabblad van de vergaderchat voordat je een nieuw bord laat maken.

## Veelvoorkomende fouten

- Het bord alleen in de vergadering laten staan en niet exporteren.
- Aannemen dat iedereen met de vergaderlink het bord achteraf kan openen.

## Controle achteraf

- Het bord is terug te vinden in de vergaderchat of in de Whiteboard-app.
- Een export of schermafbeelding staat bij de notulen.

---
id: sd-teams-shifts-frontlijnmedewerkers
title: Teams voor frontlijnmedewerkers ondersteunen: Shifts en gedeelde apparaten
category: servicedesk
subcategory: Microsoft Teams
description: Veelvoorkomende vragen over roosters in Shifts en aanmelden op gedeelde telefoons.
kind: reference
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Shifts, Intune]
tags: [teams, shifts, rooster, frontlijn, gedeeld-apparaat]
wp: [B1-K1-W1, B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers in winkel, zorg of productie gebruiken Teams vooral voor hun rooster en korte berichten, vaak op een telefoon die ze delen met collega's. Hun vragen verschillen van die van kantoorgebruikers. Dit overzicht helpt je de meest gestelde vragen snel te plaatsen.

## Veelvoorkomende vragen over Shifts

| Vraag of melding | Eerste controle |
| --- | --- |
| Ik zie mijn rooster niet | Het team heeft geen rooster, of de planner heeft het rooster nog niet gedeeld met het team |
| Ik kan geen dienst ruilen | Ruilen of aanbieden staat uit in de roosterinstellingen |
| Ik zie alleen mijn eigen diensten | Dat is de standaardweergave, kies de weergave voor het hele team |
| Verlofaanvraag bereikt niemand | Er is geen manager of planner gekoppeld aan het team |
| Klokken lukt niet | Inklokken is niet ingeschakeld voor dit rooster |

De roosterinstellingen beheert de teameigenaar of planner. De servicedesk past ze alleen aan in overleg.

## Gedeelde apparaten

Op een gedeelde telefoon of tablet meldt elke medewerker zich aan en na de dienst weer af, zodat de volgende zijn eigen gegevens ziet.

1. Controleer of het apparaat voor gedeeld gebruik is ingericht in het beheersysteem (bijvoorbeeld Intune) en niet als persoonlijk apparaat.
2. Laat de medewerker na de dienst afmelden via de afmeldoptie van de app, niet alleen de app sluiten.
3. Meldt een volgende gebruiker dat de vorige nog is aangemeld, controleer dan of de afmelding eerder is mislukt en of het apparaat de juiste modus gebruikt.
4. Bij herhaalde problemen: vraag het beheerteam het configuratieprofiel van het apparaat te controleren.

## Veelvoorkomende fouten

- Een medewerker laten aanmelden met een persoonlijk account op een gedeeld apparaat.
- Roosterinstellingen aanpassen zonder de planner te vragen.

## Controle achteraf

- De medewerker ziet zijn eigen diensten en kan de gevraagde actie uitvoeren.
- Na afmelden toont het apparaat geen gegevens van de vorige gebruiker.
- De planner is op de hoogte van gewijzigde instellingen.

---
id: sd-teams-opdrachten-onderwijs-inleveren
title: Teams Opdrachten in het onderwijs: problemen met inleveren ondersteunen
category: servicedesk
subcategory: Microsoft Teams
description: Oorzaken van mislukte inleveringen en hoe docent en student het oplossen.
kind: troubleshooting
platform: Microsoft Teams voor onderwijs
difficulty: beginner
tech: [Microsoft Teams, Opdrachten]
tags: [teams, opdrachten, onderwijs, inleveren, docent, student]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een klasteam in Teams voor onderwijs leveren studenten werk in via het onderdeel Opdrachten. Servicedesks krijgen dan meldingen als de knop Inleveren grijs is, een bestand niet wordt geaccepteerd of de docent niets ziet. Dit artikel geeft de volgorde van controles.

## Mogelijke oorzaken

| Symptoom | Oorzaak | Oplossing |
| --- | --- | --- |
| Knop Inleveren is niet actief | Er is nog geen bijlage of antwoord toegevoegd | Voeg het werk toe en probeer opnieuw |
| Bijlage wordt geweigerd | Bestandstype of grootte niet toegestaan, of bestand is in gebruik | Sla het bestand op, sluit het en voeg het opnieuw toe |
| Opdracht ontbreekt bij de student | Opdracht is ingepland of nog niet toegewezen, of student zit niet in de klas | Docent controleert planning en klaslijst |
| Inleveren na de deadline niet mogelijk | De docent heeft late inzendingen niet toegestaan | Docent past de opdracht aan of geeft de opdracht terug |
| Docent ziet inlevering niet | Student heeft opgeslagen maar niet ingeleverd | Student kiest Inleveren en controleert de bevestiging |
| Fout bij opslaan van het bestand | Opslagruimte in OneDrive is vol | Student ruimt ruimte op |

## Stappen voor de servicedesk

1. Vraag de student de statusregel van de opdracht te noemen: toegewezen, ingeleverd of teruggegeven.
2. Vraag welk type bestand is toegevoegd en of dit direct uit Teams wordt geopend of van de eigen computer komt.
3. Laat de student het werk eerst lokaal als kopie bewaren, zodat er niets verloren gaat.
4. Controleer met de docent of de opdracht nog open staat.
5. Wil de student iets aanpassen na inleveren, dan kan de docent de opdracht teruggeven aan de student. Daarna kan opnieuw worden ingeleverd.

## Veelvoorkomende fouten

- Een nieuwe opdracht laten maken terwijl de bestaande alleen teruggegeven hoeft te worden.
- De deadline van de opdracht niet controleren voordat je zoekt naar een technische fout.

## Controle achteraf

- De opdracht staat bij de docent op ingeleverd.
- De student ziet een bevestiging van inlevering.

---
id: sd-team-sharepoint-site-aanvragen
title: Nieuw team of SharePoint-site aanvragen: aanvraagproces en eigenaarschap
category: servicedesk
subcategory: Microsoft 365
description: Welke gegevens je uitvraagt en waarom minimaal twee eigenaren nodig zijn.
kind: template
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, SharePoint, Microsoft 365 groepen]
tags: [team, sharepoint, aanvraag, eigenaar, naamgeving, beheer]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als gebruikers vrij teams en sites kunnen aanmaken, ontstaat wildgroei zonder eigenaar of doel. Een vast aanvraagproces voorkomt dat. De servicedesk gebruikt hieronder een standaardformulier, zodat elke aanvraag dezelfde gegevens bevat.

## Te verzamelen gegevens

| Gegeven | Waarom |
| --- | --- |
| Naam en doel | Voor de naamgevingsafspraken en om dubbele teams te voorkomen |
| Teams of alleen een SharePoint-site | Een teamsite hoeft niet altijd een chat te hebben |
| Minimaal twee eigenaren | Voorkomt een groep zonder beheerder als één eigenaar vertrekt |
| Privacy: privé of openbaar | Bepaalt wie zelf kan toetreden |
| Gevoeligheid van de gegevens | Bepaalt het gevoeligheidslabel |
| Externe gasten nodig? | Gasten vragen extra goedkeuring |
| Verwachte einddatum | Helpt bij opruimen van tijdelijke projecten |

## Aanvraagtemplate

```text
Aanvraag nieuw team of site
Naam:
Doel (1 zin):
Type: team / alleen site
Eigenaar 1:
Eigenaar 2:
Privacy: privé / openbaar
Gevoeligheidslabel:
Externe gasten: ja / nee (indien ja: wie en waarom)
Einddatum of bewaartermijn:
```

## Stappen

1. Controleer of er al een team of site met dezelfde functie bestaat.
2. Controleer dat er twee eigenaren zijn opgegeven, bij voorkeur van verschillende afdelingen of rollen.
3. Maak het team of de site aan volgens de naamgevingsafspraak van de organisatie.
4. Laat de eigenaren bevestigen dat ze de rol hebben en weten dat zij leden en gasten beheren.
5. Noteer het resultaat met de link en de eigenaren in het ticket.

## Veelvoorkomende fouten

- Een team met één eigenaar aanmaken. Vertrekt die persoon, dan moet een beheerder het beheer overnemen.
- Een privékanaal of site aanmaken zonder vast te leggen wie toegang mag geven.

## Controle achteraf

- Het team of de site heeft twee actieve eigenaren.
- Naam, privacy en label komen overeen met de aanvraag.
- De eigenaren hebben de link ontvangen.

---
id: sd-power-automate-flow-stopt
title: Power Automate-flow van een gebruiker werkt niet meer: verbindingen en eigenaar
category: servicedesk
subcategory: Microsoft 365
description: Eerste diagnose bij een mislukte flow, zoals verlopen verbindingen of een vertrokken eigenaar.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Power Automate]
tags: [power-automate, flow, verbinding, eigenaar, uitvoeringsgeschiedenis]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat een eigen automatisering, bijvoorbeeld het opslaan van mailbijlagen of een goedkeuringsflow, niet meer draait. Meestal ligt de oorzaak bij een verbinding die niet meer geldig is of bij de eigenaar van de flow. Met deze stappen bepaal je dat voordat je een beheerder inschakelt.

## Stappen

1. Laat de gebruiker de flow openen in Power Automate (make.powerautomate.com) via Mijn flows.
2. Controleer of de flow is ingeschakeld. Staat hij uit, bekijk dan eerst waarom.
3. Open de uitvoeringsgeschiedenis (28 dagen) en kijk naar de laatste mislukte uitvoering. De foutmelding noemt vaak de stap en de reden.
4. Controleer onder Gegevens of Verbindingen of er een verbinding een melding heeft zoals herstel of fout.
5. Kies bij zo'n verbinding de herstelactie en meld opnieuw aan. Sla de flow op en voer een test uit.

## Veelvoorkomende oorzaken

| Oorzaak | Herkenning | Oplossing |
| --- | --- | --- |
| Wachtwoord gewijzigd of MFA opnieuw ingesteld | Verbinding vraagt om aanmelden | Verbinding opnieuw autoriseren |
| Eigenaar is vertrokken of account uitgeschakeld | Flow mislukt bij elke uitvoering | Beheerder voegt een nieuwe eigenaar toe, die de verbindingen overneemt |
| Licentie van de gebruiker is verlopen | Premium-actie wordt geweigerd | Licentie herstellen of flow aanpassen |
| Bron is gewijzigd of verwijderd | Fout over ontbrekende lijst, map of bestand | Verwijzing in de flow aanpassen |
| Beleid blokkeert een connector | Melding over gegevensverlies-preventie | Beheerder beoordeelt het beleid |

## Aanbevelingen

- Laat belangrijke flows altijd een tweede eigenaar hebben.
- Bouw bedrijfskritische flows niet onder een persoonlijk account, maar in een oplossing met een servicecontext volgens de afspraken van de organisatie.

## Controle achteraf

- De testuitvoering is geslaagd.
- De flow staat aan en de uitvoeringsgeschiedenis toont geen fouten meer.
- Er is een tweede eigenaar toegevoegd.

---
id: sd-power-bi-rapport-geen-toegang
title: Power BI-rapport opent niet: licentie, werkruimte en deelrechten
category: servicedesk
subcategory: Microsoft 365
description: Controlepunten wanneer een gebruiker een gedeeld Power BI-rapport niet kan bekijken.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Power BI]
tags: [power-bi, rapport, licentie, werkruimte, rechten]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker krijgt een link naar een Power BI-rapport, maar ziet een melding over toegang of een leeg rapport. De oorzaak ligt meestal bij licentie, werkruimte of deelrechten. Dit artikel geeft de controlevolgorde.

## Controlepunten

| Controle | Toelichting |
| --- | --- |
| Heeft de gebruiker de juiste licentie? | Voor het bekijken van gedeelde inhoud is meestal een Pro- of Premium Per User-licentie nodig, tenzij de werkruimte op een geschikte capaciteit staat. De beheerder weet welke vorm geldt |
| Is het rapport rechtstreeks gedeeld? | Een link werkt alleen voor de personen of groepen aan wie is gedeeld |
| Zit de gebruiker in de werkruimte? | De rollen zijn Beheerder, Lid, Inzender en Viewer. Een viewer kan alleen bekijken |
| Is er een app gepubliceerd? | Dan bepaalt de doelgroep van de app wie toegang heeft, niet de werkruimte |
| Is de gebruiker aangemeld met het juiste account? | Een privé-account of een ander tenantaccount geeft een toegangsmelding |
| Gaat het om rijbeveiliging? | Een gebruiker kan het rapport openen maar ziet geen gegevens als zijn account in geen enkele rol zit |
| Is de gegevensbron bereikbaar? | Zonder geldige verversing of gegevensbronreferenties blijft het rapport leeg of verouderd |

## Stappen

1. Noteer de exacte melding en de link van het rapport.
2. Controleer de licentie van de gebruiker in het Microsoft 365-beheercentrum.
3. Vraag de rapporteigenaar het delen of de rol in de werkruimte te controleren en de gebruiker, of beter een beveiligingsgroep, toe te voegen.
4. Bij een app: laat de eigenaar de doelgroep aanpassen en de app bijwerken.
5. Is het rapport leeg, laat de eigenaar de verversingsgeschiedenis van het semantisch model bekijken.

## Veelvoorkomende fouten

- Rechten per persoon toekennen in plaats van via een groep.
- Een leeg rapport aanzien voor een toegangsprobleem, terwijl de verversing is mislukt.

## Controle achteraf

- De gebruiker opent het rapport en ziet de verwachte gegevens.
- De toegang loopt via een groep of rol die in het ticket staat.
