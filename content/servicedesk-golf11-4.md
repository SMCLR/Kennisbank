---
id: myaccount-portaal-uitleggen
title: Het Mijn Account-portaal van Microsoft uitleggen: beveiligingsgegevens, apparaten en aanmeldingen
category: servicedesk
subcategory: accounts en toegang
description: Laat zien hoe gebruikers zelf hun beveiligingsgegevens, apparaten en recente aanmeldingen beheren.
kind: concept
platform: Microsoft 365 / Microsoft Entra ID
difficulty: beginner
tech: [Microsoft 365, Microsoft Entra ID, MFA]
tags: [mijn account, beveiligingsgegevens, mfa, apparaten, aanmeldingen, selfservice, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Veel meldingen over MFA, een nieuwe telefoon of een verdachte aanmelding kan de gebruiker zelf afhandelen in het Mijn Account-portaal. Met deze uitleg verwijs je gebruikers er gericht naar door, zodat de servicedesk minder routinewerk heeft.

> [!VERIFIEER] Welke onderdelen zichtbaar zijn, hangt af van het beleid van de organisatie. Controleer dit in de eigen tenant.

## Waar vind je het portaal

Het portaal staat op `https://myaccount.microsoft.com`. De gebruiker meldt zich aan met het werkaccount. Een privé-Microsoft-account heeft een andere pagina, dus controleer eerst welk account is gebruikt.

## Wat kan de gebruiker er doen

| Tegel | Wat de gebruiker doet | Wanneer relevant |
|---|---|---|
| Beveiligingsgegevens | Aanmeldmethode toevoegen, wijzigen of verwijderen, zoals de authenticator-app of een telefoonnummer | Nieuwe telefoon, MFA-prompt komt niet meer aan |
| Apparaten | Gekoppelde apparaten bekijken en een verloren apparaat uitschakelen, als het beleid dat toestaat | Verlies of diefstal van een laptop |
| Wachtwoord | Het wachtwoord wijzigen | Wachtwoord is bekend bij een ander of bijna verlopen |
| Recente activiteit | Recente aanmeldingen controleren op plaats en tijdstip | Melding van een ongewone aanmelding |
| Groepen en Mijn apps | Groepslidmaatschap en toegewezen applicaties bekijken | Vraag over ontbrekende toegang |

## Veelvoorkomende gebruikersvragen

1. De gebruiker krijgt geen MFA-prompt meer op de oude telefoon: laat de gebruiker via een nog werkende methode aanmelden en een nieuwe methode toevoegen. Lukt dat niet, dan reset de servicedesk de methoden na identiteitscontrole.
2. De gebruiker ziet een onbekende aanmelding: laat het wachtwoord direct wijzigen en maak een beveiligingsmelding aan.
3. De gebruiker wil meerdere methoden hebben: adviseer minstens twee, zodat verlies van één telefoon niet tot uitsluiting leidt.

> [!LET OP] Vraag de gebruiker nooit om een wachtwoord of MFA-code door te geven. Laat de gebruiker de wijziging zelf uitvoeren.

## Controle achteraf

- De gebruiker heeft minimaal twee werkende aanmeldmethoden.
- Een testaanmelding op een nieuwe sessie lukt zonder hulp.
- Een verdachte aanmelding is vastgelegd in de melding en, indien nodig, doorgezet naar beveiliging.
- De gebruiker weet waar het portaal staat voor een volgende keer.

---
id: nieuwe-groepsrechten-pas-na-aanmelden
title: Nieuwe groepsrechten werken pas na opnieuw aanmelden: tokens uitleggen
category: servicedesk
subcategory: accounts en toegang
description: Verklaart waarom toegekende rechten niet direct werken en hoe je de gebruiker laat vernieuwen.
kind: troubleshooting
platform: Windows 11 / Microsoft Entra ID / Active Directory
difficulty: beginner
tech: [Active Directory, Microsoft Entra ID, Kerberos, Windows]
tags: [groepslidmaatschap, token, kerberos, opnieuw aanmelden, rechten, toegang geweigerd]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Na het toevoegen aan een beveiligingsgroep zegt de gebruiker vaak dat de toegang nog niet werkt. De rechten staan wel goed, maar de gebruiker werkt met een toegangstoken dat bij de aanmelding is uitgegeven en dat de nieuwe groep nog niet bevat.

## Waarom het niet direct werkt

| Situatie | Wat er gebeurt | Oplossing |
|---|---|---|
| Aanmelding op Windows met Active Directory | Het Kerberos-ticket en de lokale token bevatten de groepen van het inlogmoment | Afmelden en opnieuw aanmelden |
| Cloudtoepassing met Entra ID | Het token wordt pas na verloop of vernieuwing opnieuw uitgegeven | Afmelden bij de app of browser en opnieuw aanmelden |
| Wijziging op een andere domeincontroller | Replicatie kan enkele minuten duren | Wacht kort en controleer dan opnieuw |
| Dynamische groep | Het lidmaatschap wordt pas na verwerking bijgewerkt | Wacht op de verwerking en controleer het lidmaatschap |

## Stappen

1. Controleer dat de gebruiker daadwerkelijk lid is van de groep in de beheeromgeving.
2. Laat de gebruiker afmelden en opnieuw aanmelden. Een herstart is niet nodig.
3. Controleer de groepen in de huidige sessie en vernieuw zo nodig de tickets:

```text safe
whoami /groups
klist purge
```

4. Staat de groep nog niet in de lijst, controleer dan of het lidmaatschap is opgeslagen en of de groep op de juiste plek is geplaatst (geneste groepen).
5. Gaat het om een cloudtoepassing, laat dan de browsersessie sluiten of gebruik een InPrivate-venster voor een snelle test.

> [!LET OP] `klist purge` verwijdert alleen de lokale Kerberos-tickets van de ingelogde gebruiker. Er gaan geen gegevens verloren.

## Controle achteraf

- `whoami /groups` toont de nieuwe groep.
- De gebruiker heeft toegang tot de gevraagde map of applicatie.
- In de melding staat dat opnieuw aanmelden de oorzaak was, zodat collega's het volgende keer direct adviseren.

---
id: werk-of-prive-microsoft-account-verwarring
title: Werkaccount en privé-Microsoft-account door elkaar: aanmeldproblemen in Office oplossen
category: servicedesk
subcategory: accounts en toegang
description: Helpt verwarring tussen persoonlijk en zakelijk account bij Office-aanmelding te herkennen en op te lossen.
kind: troubleshooting
platform: Microsoft 365 Apps / Windows 11
difficulty: beginner
tech: [Microsoft 365 Apps, Microsoft Entra ID, Windows 11]
tags: [office, aanmelden, privé-account, werkaccount, licentie, onedrive, tenant]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een gebruiker die Office heeft aangemeld met een privé-Microsoft-account (bijvoorbeeld een outlook.com-adres) ziet geen zakelijke bestanden, krijgt de melding dat het product niet is gelicentieerd of kan niet delen met collega's. Hier leer je de verwarring herkennen en herstellen.

## Herkennen

| Signaal | Mogelijke oorzaak |
|---|---|
| Rechtsboven in Word staat een privé-adres | Office is met het verkeerde account geactiveerd |
| Melding over een niet-gelicentieerd product | Aanmelding zonder Microsoft 365-licentie |
| Twee OneDrive-wolken in de taakbalk | Persoonlijke en zakelijke OneDrive staan naast elkaar |
| Bestand van collega opent met "Geen toegang" | Gebruiker heeft de link geopend met het andere account |
| Het aanmeldscherm vraagt "Werk- of schoolaccount of persoonlijk account?" | Het e-mailadres bestaat in beide werelden |

## Oplossen

1. Vraag welk e-mailadres de gebruiker rechtsboven in Word of Outlook ziet.
2. Laat de gebruiker in Word kiezen voor `Bestand > Account` en het verkeerde account afmelden.
3. Meld aan met het werkaccount en kies bij de vraag het type `Werk- of schoolaccount`.
4. Controleer in de browser via `https://www.microsoft365.com` dat de aanmelding het werkaccount toont.
5. Is het verkeerde account ook aan Windows gekoppeld, verwijder het dan via `Instellingen > Accounts > E-mail en accounts` voor de Office-apps.
6. Open de deellink van de collega opnieuw met het werkaccount, bij voorkeur in een nieuw InPrivate-venster.

> [!TIP] Adviseer gebruikers om bij een privé-account een ander e-mailadres te gebruiken dan het werkadres. Dat voorkomt de vraag welk type account bedoeld wordt.

## Controle achteraf

- Rechtsboven in Office staat het werkaccount.
- `Bestand > Account` meldt een actief abonnement.
- Zakelijke bestanden zijn zichtbaar en delen met collega's werkt.
- De gebruiker weet hoe hij de twee accounts uit elkaar houdt.

---
id: teams-wisselen-tussen-organisaties-gast
title: Wisselen tussen organisaties in Teams als gast in een andere tenant
category: servicedesk
subcategory: microsoft 365
description: Legt uit hoe gebruikers als gast van organisatie wisselen en waarom ze dan berichten missen.
kind: concept
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams, Microsoft Entra ID, B2B-gasttoegang]
tags: [teams, gast, tenant, organisatie wisselen, meldingen, externe toegang]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een gebruiker die gast is in Teams van een andere organisatie, werkt in meerdere tenants. De gebruiker moet bewust wisselen en mist anders berichten en vergaderingen van de andere organisatie. Dit artikel legt het gedrag uit.

## Hoe het werkt

Een gastaccount staat in de tenant van de andere organisatie. In Teams kies je rechtsboven bij je profielfoto de organisatie waarin je wilt werken. Elke organisatie heeft eigen teams, chats en meldingen.

| Situatie | Gevolg |
|---|---|
| Gebruiker werkt in de eigen organisatie | Meldingen van de andere tenant komen niet altijd direct binnen |
| Gebruiker wisselt naar de andere tenant | Teams herlaadt en toont de teams van die organisatie |
| Uitnodiging voor een vergadering van de andere tenant | Deelnemen kan via de koppeling in de uitnodiging |
| Gast ziet geen teams | Gastaccount is nog niet geaccepteerd of is verlopen |

## Stappen voor de gebruiker

1. Open Teams en klik rechtsboven op de profielfoto.
2. Kies onder de lijst met organisaties de gewenste organisatie. Teams laadt dan opnieuw.
3. Open de pagina `Activiteit` om gemiste meldingen van die organisatie te zien.
4. Gebruik de uitnodiging in de agenda om rechtstreeks aan een vergadering deel te nemen.

## Stappen voor de servicedesk

1. Controleer of het gastaccount in de andere tenant bestaat en is geaccepteerd. Dit beheert de andere organisatie, niet jullie eigen beheerders.
2. Vraag de gebruiker de uitnodigingsmail opnieuw te openen en de toestemming te geven.
3. Test met een nieuw InPrivate-venster en Teams in de browser om clientproblemen uit te sluiten.
4. Blijft het probleem bestaan, schakel dan de contactpersoon van de andere organisatie in.

> [!VERIFIEER] Welke functies een gast heeft, bepaalt de andere organisatie. Jullie eigen instellingen zijn daarop niet van invloed.

## Controle achteraf

- De gebruiker ziet in beide organisaties de juiste teams.
- Een testvergadering van de andere tenant is gelukt.
- De gebruiker weet dat hij handmatig moet wisselen om alles te zien.

---
id: wachtwoordzin-kiezen-gebruikersuitleg
title: Sterke wachtwoordzin kiezen: uitleg voor gebruikers
category: servicedesk
subcategory: beveiliging
description: Geeft een eenvoudige uitleg en voorbeelden om gebruikers een sterke, onthoudbare wachtwoordzin te laten kiezen.
kind: concept
platform: Algemeen
difficulty: beginner
tech: [Wachtwoordbeleid, MFA, Wachtwoordmanager]
tags: [wachtwoordzin, wachtwoord, sterk wachtwoord, beveiliging, voorlichting, wachtwoordmanager]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Gebruikers kiezen vaak korte wachtwoorden met een cijfer erachter. Een wachtwoordzin is langer, makkelijker te onthouden en moeilijker te raden. Gebruik deze uitleg als tekst voor een melding, een poster of een gesprek aan de balie.

## Uitleg in gewone taal

Lengte telt zwaarder dan ingewikkelde tekens. Een zin van vier of meer willekeurige woorden is sterker dan een kort wachtwoord vol symbolen.

| Aanpak | Voorbeeld | Beoordeling |
|---|---|---|
| Kort met trucjes | `Welkom01!` | Zwak, staat in lijsten van veelgebruikte wachtwoorden |
| Persoonlijke gegevens | Naam van kind plus geboortejaar | Zwak, een ander kan het raden |
| Willekeurige woorden | tafel regen koekje paars lamp | Sterk en goed te onthouden |
| Zin met eigen woorden | mijn fiets staat altijd in de blauwe schuur | Sterk, maar kies niets wat bekend is |

De voorbeelden zijn alleen ter illustratie. Gebruik ze nooit zelf als wachtwoord.

## Tips voor gebruikers

1. Kies minimaal vier willekeurige woorden of de lengte die het beleid van de organisatie vraagt.
2. Gebruik geen titel van een liedje, spreekwoord of citaat.
3. Gebruik per dienst een ander wachtwoord. Lekt één dienst, dan zijn de andere veilig.
4. Combineer het wachtwoord met MFA waar dat kan.
5. Gebruik een wachtwoordmanager voor alle andere wachtwoorden, zodat je maar één zin hoeft te onthouden.
6. Deel het wachtwoord nooit, ook niet met de servicedesk. De servicedesk vraagt er nooit om.

> [!LET OP] Werk nooit met een voorbeeld uit een uitleg of poster als eigen wachtwoord. Wat openbaar staat, staat in aanvalslijsten.

## Wat de servicedesk kan doen

- Verwijs naar het wachtwoordbeleid van de organisatie voor minimale lengte en eisen.
- Help bij het instellen van een wachtwoordmanager en MFA.
- Meld een vermoeden van een gelekt wachtwoord direct als beveiligingsmelding.

## Controle achteraf

- De gebruiker kan uitleggen waarom lengte belangrijker is dan trucjes.
- Het nieuwe wachtwoord voldoet aan het beleid en is nergens anders gebruikt.
- MFA is voor het account ingeschakeld.

---
id: groepslidmaatschap-self-service-aanvragen
title: Lid worden van een Microsoft 365-groep of distributielijst via selfservice
category: servicedesk
subcategory: accounts en toegang
description: Beschrijft hoe gebruikers zelf lidmaatschap aanvragen en wie dit goedkeurt.
kind: procedure
platform: Microsoft 365 / Outlook / Microsoft Entra ID
difficulty: beginner
tech: [Microsoft 365-groepen, Outlook, Microsoft Entra ID]
tags: [microsoft 365-groep, distributielijst, lidmaatschap, goedkeuring, selfservice, eigenaar]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Gebruikers willen vaak lid worden van een team, een groepsmailbox of een distributielijst. Als de groep dit toestaat, kunnen ze dat zelf aanvragen. Zo hoeft de servicedesk niet bij elke aanvraag in te grijpen.

## Wanneer kan het zelf

| Type | Zelf aanvragen mogelijk? | Wie keurt goed |
|---|---|---|
| Openbare Microsoft 365-groep | Ja, gebruiker kan direct lid worden | Niemand, lid direct |
| Privé Microsoft 365-groep | Ja, als aanvraag | De groepseigenaar |
| Distributielijst met open lidmaatschap | Ja, als de beheerder dat heeft toegestaan | Geen of de eigenaar |
| Distributielijst met gesloten lidmaatschap | Nee | Beheerder voegt toe |
| Beveiligingsgroep | Alleen als selfservice is ingeschakeld | Eigenaar of beheerder |

## Stappen voor de gebruiker

1. Open Outlook en zoek de groep onder `Groepen`, of ga naar `https://myaccount.microsoft.com` en kies `Groepen`.
2. Kies `Lid worden` bij een openbare groep, of `Toegang aanvragen` bij een privégroep.
3. Voeg eventueel een korte reden toe. De eigenaar krijgt een bericht.
4. Wacht op goedkeuring. Na akkoord moet de gebruiker mogelijk opnieuw aanmelden om de toegang te zien.

## Stappen voor de servicedesk

1. Zoek de groep op en controleer wie eigenaar is.
2. Is er geen eigenaar, leg de aanvraag dan neer bij de afdeling die de groep beheert, niet automatisch bij de beheerder.
3. Controleer of de groep selfservice toestaat. Zo niet, werk dan met een formeel verzoek met goedkeuring.
4. Leg vast wie heeft goedgekeurd.

> [!LET OP] Voeg niemand toe aan een groep met toegang tot gevoelige gegevens zonder akkoord van de eigenaar. Dit is een rechtenwijziging en moet te herleiden zijn.

## Controle achteraf

- De gebruiker staat in de ledenlijst van de groep.
- De groepsmail en bijbehorende bestanden zijn zichtbaar.
- De goedkeuring staat in de melding.
- Bij groepen zonder eigenaar is een voorstel gedaan om een eigenaar aan te wijzen.

---
id: teams-telefonie-doorschakelen-voicemail
title: Teams-telefonie: doorschakelen, voicemail en belgroepen instellen
category: servicedesk
subcategory: microsoft 365
description: Legt uit hoe gebruikers in Teams hun doorschakeling, voicemail en belgroep instellen.
kind: procedure
platform: Microsoft Teams Phone
difficulty: gemiddeld
tech: [Microsoft Teams, Teams Phone]
tags: [teams telefonie, doorschakelen, voicemail, belgroep, gesprekken, afwezig]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Als de organisatie telefonie via Teams gebruikt, willen gebruikers inkomende gesprekken doorschakelen, voicemail instellen of tegelijk met collega's gebeld worden. Dit artikel geeft de servicedesk een kader om te helpen.

> [!VERIFIEER] De opties hangen af van de licentie (Teams Phone) en van het beleid. Menunamen kunnen per versie van Teams verschillen.

## Instellingen voor de gebruiker

De instellingen staan in Teams onder `Instellingen` en dan `Gesprekken`. Daar vind je de afhandeling van binnenkomende gesprekken.

| Wens | Instelling | Opmerking |
|---|---|---|
| Alles doorschakelen | Doorschakelen naar nummer of collega | Controleer of externe nummers zijn toegestaan |
| Doorschakelen bij geen antwoord | Als je niet opneemt, na enkele seconden | Alleen bruikbaar als iemand mee kan nemen |
| Voicemail | Gesprek naar voicemail sturen | Begroeting en taal zijn instelbaar |
| Tegelijk bellen | Gelijktijdig laten overgaan op een tweede apparaat of collega | Handig voor een vertegenwoordiger |
| Belgroep | Gesprekken delen met een groep collega's | De groepsleden en volgorde bepaalt de gebruiker |

## Stappen bij een melding

1. Vraag of de gebruiker een telefoonnummer en een Teams Phone-licentie heeft.
2. Laat de gebruiker in `Instellingen > Gesprekken` de gewenste afhandeling kiezen.
3. Test met een gesprek vanaf een ander toestel, dus niet vanaf hetzelfde account.
4. Werkt doorschakelen naar een extern nummer niet, controleer dan het beleid dat externe doorschakeling toestaat. Dit kan alleen de beheerder aanpassen.
5. Komt voicemail niet binnen, controleer dan of de voicemail is ingeschakeld voor de gebruiker en of de postvak niet vol is.

## Veelvoorkomende fouten

- De gebruiker schakelt door naar zichzelf, waardoor gesprekken in een lus raken.
- De doorschakeling staat nog aan na vakantie en collega's weten dat niet.
- De belgroep bevat iemand die al is uitgeschakeld.

## Controle achteraf

- Een testgesprek komt aan op het juiste toestel of in de voicemail.
- De gebruiker weet hoe de doorschakeling weer uit te zetten.
- Wijzigingen aan beleid of nummers zijn vastgelegd voor de beheerder.

---
id: teams-town-hall-webinar-ondersteunen
title: Teams town hall en webinar ondersteunen: rollen, registratie en producer
category: servicedesk
subcategory: microsoft 365
description: Beschrijft de rollen en veelvoorkomende problemen bij grote Teams-evenementen.
kind: reference
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Teams Premium]
tags: [town hall, webinar, producer, registratie, presentator, evenement, teams]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een town hall of webinar in Teams werkt met andere rollen dan een gewone vergadering. De servicedesk krijgt vaak vragen kort voor het evenement. Dit overzicht helpt bij het snel plaatsen van de vraag.

> [!VERIFIEER] Beschikbaarheid en licentie-eisen verschillen per organisatie en abonnement. Controleer dit bij het beheer van Microsoft 365 voordat je de gebruiker iets belooft.

## Rollen

| Rol | Taak | Let op |
|---|---|---|
| Organisator | Maakt het evenement, stelt opties in en wijst rollen toe | Er is minimaal één organisator nodig |
| Medeorganisator | Kan instellingen mee beheren | Wijs er één extra aan voor het geval de organisator uitvalt |
| Presentator | Spreekt of deelt scherm | Moet voor aanvang zijn toegewezen |
| Producer | Beheert het verloop van de uitzending, zoals wie in beeld is | Vaak een aparte collega naast de spreker |
| Deelnemer | Kijkt en kan vragen stellen als dat is ingeschakeld | Heeft geen camera of microfoon |

## Veelvoorkomende problemen

| Probleem | Controle |
|---|---|
| Deelnemer ontvangt geen registratiemail | Spamfolder, juist e-mailadres en of registratie is ingeschakeld |
| Presentator kan niet delen | Controleer de rol en of de presentator is aangemeld met het juiste account |
| Het evenement is niet te openen voor externen | Controleer of externe deelname is toegestaan |
| Vraag-en-antwoord is niet zichtbaar | De optie is bij het aanmaken niet aangezet |
| Geen opname of transcript achteraf | Controleer de instellingen en het beleid |

## Voorbereiding door de servicedesk

1. Plan een korte test met alle presentatoren, minimaal een dag eerder.
2. Controleer dat alle presentatoren zijn aangemeld in de desktop-app van Teams.
3. Laat iedereen microfoon, camera en schermdelen testen.
4. Spreek af wie contactpersoon is tijdens het evenement en via welk kanaal, bijvoorbeeld een aparte telefoonlijn of chat buiten het evenement.

## Controle achteraf

- Alle rollen zijn toegewezen en getest.
- Registratie, vraag-en-antwoord en opname staan zoals afgesproken.
- Na afloop is gecontroleerd of de opname beschikbaar is voor de organisator.
- Problemen zijn vastgelegd om de volgende keer te voorkomen.

---
id: microsoft-bookings-afspraken-ondersteunen
title: Microsoft Bookings-afsprakenpagina ondersteunen bij storingen
category: servicedesk
subcategory: microsoft 365
description: Behandelt veelvoorkomende problemen met beschikbaarheid, bevestigingsmails en medewerkers in Bookings.
kind: troubleshooting
platform: Microsoft Bookings / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Bookings, Outlook, Microsoft 365]
tags: [bookings, afspraken, beschikbaarheid, bevestigingsmail, medewerkers, agenda, publieke pagina]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met Microsoft Bookings kunnen klanten of collega's zelf een afspraak plannen. Gaat er iets mis, dan zijn tijden niet beschikbaar, komt een mail niet aan of staat een medewerker niet in de lijst. Dit artikel geeft een diagnosepad.

> [!VERIFIEER] Beschikbaarheid van Bookings en de exacte instellingen hangen af van de licentie en het beleid van de organisatie.

## Diagnosepad

| Symptoom | Mogelijke oorzaak | Actie |
|---|---|---|
| Geen tijden beschikbaar | Openingstijden of agenda van de medewerker zijn vol of niet ingesteld | Controleer de openingstijden en de Outlook-agenda van de medewerker |
| Klant ontvangt geen bevestiging | Mail in spam of onjuist adres | Controleer spam en laat een testafspraak maken |
| Medewerker ontbreekt bij een dienst | Medewerker is niet gekoppeld aan de dienst | Koppel de medewerker aan de dienst in de beheerinstellingen |
| Afspraak staat niet in de agenda | Agenda is niet gekoppeld of de medewerker heeft de uitnodiging geweigerd | Controleer de koppeling en de uitnodiging |
| Pagina is niet bereikbaar | Pagina is niet gepubliceerd of toegang is beperkt | Controleer de instelling voor de publieke pagina |
| Teams-vergadering ontbreekt in de uitnodiging | Onlinevergadering is voor de dienst niet ingeschakeld | Zet de optie bij de dienst aan |

## Stappen

1. Vraag de gebruiker welke pagina, dienst en medewerker het betreft.
2. Maak zelf een testafspraak als klant, in een privévenster van de browser.
3. Controleer of de medewerker beschikbaar is in zijn eigen Outlook-agenda. Een afspraak of afwezigheid blokkeert de tijd.
4. Controleer de minimale en maximale vooruitplantijd en de buffertijd van de dienst. Een te lange buffer verbergt veel tijden.
5. Pas niets aan zonder de eigenaar van de pagina te informeren, omdat klanten de pagina gebruiken.

> [!LET OP] Wijzigingen op een publieke boekingspagina zijn direct zichtbaar voor klanten. Test wijzigingen eerst met een eigen afspraak.

## Controle achteraf

- Een testafspraak is gemaakt en staat in de agenda van de medewerker.
- De bevestigingsmail is aangekomen.
- De pagina toont de verwachte tijden.
- De eigenaar weet wat is aangepast.

---
id: planner-to-do-taken-niet-zichtbaar
title: Planner- en To Do-taken worden niet getoond of gesynchroniseerd
category: servicedesk
subcategory: microsoft 365
description: Geeft een diagnosepad voor ontbrekende of niet-gesynchroniseerde taken in Planner en To Do.
kind: troubleshooting
platform: Microsoft 365 / Planner / To Do
difficulty: beginner
tech: [Microsoft Planner, Microsoft To Do, Microsoft 365]
tags: [planner, to do, taken, synchronisatie, toegewezen aan mij, teams, ontbrekende taken]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Gebruikers verwachten dat taken uit Planner terugkomen in To Do en andersom. Als ze iets missen, ligt dat meestal aan de manier waarop de koppeling werkt, niet aan een kapotte app. Hier vind je een volgorde om het probleem te bepalen.

> [!VERIFIEER] Het gedrag van de koppeling kan per versie en tenant verschillen. Test altijd met een voorbeeldtaak.

## Wat hoort waar

| Taaktype | Zichtbaar in To Do | Opmerking |
|---|---|---|
| Planner-taak, aan de gebruiker toegewezen | Ja, onder de lijst met toegewezen taken | Kan met vertraging verschijnen |
| Planner-taak, niet toegewezen | Nee | Alleen zichtbaar in Planner zelf |
| Eigen To Do-taak | Alleen in To Do | Verschijnt niet in Planner |
| Taak uit een gemarkeerde mail | Ja, in de lijst met gemarkeerde e-mail | Hangt af van de mailbox |
| Taak in een gedeelde lijst | Ja, voor de leden van de lijst | Gebruiker moet de uitnodiging hebben geaccepteerd |

## Diagnose

1. Controleer eerst of de taak echt aan de gebruiker is toegewezen. Een taak die alleen in het plan staat, komt niet in To Do.
2. Open dezelfde taak in de webversie van Planner of To Do. Staat de taak daar wel, dan ligt het probleem bij de app of de synchronisatie.
3. Laat de gebruiker de app volledig sluiten en opnieuw openen, of de lijst handmatig verversen.
4. Controleer of de gebruiker is aangemeld met hetzelfde werkaccount in Planner en To Do.
5. Controleer of het plan is verplaatst, verwijderd of de gebruiker uit de groep is verwijderd. Dan verdwijnen taken uit het overzicht.
6. Wacht minimaal enkele minuten na een wijziging voordat je verder zoekt.
7. Blijft het mis, test dan in een InPrivate-venster en vergelijk met een tweede gebruiker uit hetzelfde plan.

## Controle achteraf

- De testtaak is zichtbaar in Planner en, als die is toegewezen, ook in To Do.
- Een wijziging in de ene app verschijnt na korte tijd in de andere.
- De gebruiker weet het verschil tussen toegewezen taken en eigen taken.
- Is een groepslidmaatschap de oorzaak, dan is dat hersteld via de eigenaar van de groep.
