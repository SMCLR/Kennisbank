---
id: sd-computernaam-serienummer-opzoeken
title: Computernaam, serienummer en IP-adres laten opzoeken door een gebruiker
category: servicedesk
subcategory: Werkplek
description: Eenvoudige manieren om apparaatgegevens telefonisch door de gebruiker te laten vinden.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows 11, PowerShell, ipconfig]
tags: [computernaam, serienummer, ip-adres, hostname, ipconfig, instellingen, telefonisch, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij bijna elke melding heb je de computernaam, het serienummer of het IP-adres nodig om het apparaat in het beheersysteem te vinden. De gebruiker zit aan de telefoon en kan niet technisch meedenken. Met deze korte routes vindt hij de gegevens zonder kennis van de opdrachtprompt.

## Welke route past bij welke gegevens

| Gegeven | Eenvoudigste route voor de gebruiker | Alternatief |
| --- | --- | --- |
| Computernaam | Instellingen, Systeem, Info: regel Apparaatnaam | Opdrachtprompt: `hostname` |
| Serienummer | Sticker op de onderkant of achterkant van het apparaat | PowerShell-opdracht hieronder |
| IP-adres | Opdrachtprompt: `ipconfig` | Instellingen, Netwerk en internet, Eigenschappen |
| Windows-versie | `Win + R`, typ `winver` | Instellingen, Systeem, Info |

## Stappen

1. Laat de gebruiker op `Win + R` drukken, `cmd` typen en op Enter drukken.
2. Laat hem `hostname` typen. De regel die verschijnt is de computernaam.
3. Laat hem `ipconfig` typen en zoeken naar de regel `IPv4-adres` bij de actieve adapter (Ethernet of Wi-Fi).
4. Vraag voor het serienummer eerst naar de sticker. Lukt dat niet, open dan PowerShell (zoek `PowerShell` in het Startmenu) en laat de volgende opdracht uitvoeren.

```powershell safe
Get-CimInstance Win32_BIOS | Select-Object SerialNumber
```

Op sommige merken en virtuele machines staat hier een algemene tekst in plaats van een echt serienummer. Gebruik dan de sticker of de fabrikantsite.

## Voorbeeld

```text output
SerialNumber
------------
PF3X1ABC
```

## Veelvoorkomende fouten

- Het IPv4-adres van een virtuele adapter (bijvoorbeeld van VPN of Hyper-V) doorgeven in plaats van dat van de actieve adapter.
- Het serienummer en het inventarisnummer van de organisatie door elkaar halen.
- Letters en cijfers fonetisch laten spellen is foutgevoelig: laat de gebruiker de waarde liever in de chat plakken.

## Controle achteraf

- Zoek de computernaam op in het beheersysteem en controleer dat de gebruiker en het apparaattype kloppen.
- Noteer computernaam en serienummer in het ticket, zodat een volgende melding sneller gaat.

---
id: sd-automatisch-doorsturen-extern-geblokkeerd
title: Automatisch doorsturen naar een privé-e-mailadres geblokkeerd: beleid uitleggen
category: servicedesk
subcategory: E-mail en Outlook
description: Waarom externe doorstuurregels worden tegengehouden en welke alternatieven er zijn.
kind: concept
platform: Exchange Online / Outlook
difficulty: beginner
tech: [Exchange Online, Outlook, Microsoft 365]
tags: [doorsturen, externe doorstuurregel, privémail, uitgaand spambeleid, beleid, gegevenslek, servicedesk]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers willen mail doorsturen naar een privéadres, bijvoorbeeld tijdens verlof. Veel organisaties blokkeren dit, omdat zakelijke gegevens dan buiten het eigen beheer komen. Dit artikel helpt je het beleid rustig uit te leggen en een werkbaar alternatief te bieden.

## Wat er gebeurt

In Exchange Online bepaalt het uitgaande spambeleid of automatisch doorsturen naar externe adressen mag. De standaardinstelling is door het systeem beheerd en blokkeert dit doorsturen. De regel zelf wordt vaak wel opgeslagen, maar de doorgestuurde berichten komen niet aan. De afzender of de gebruiker ziet soms een bounce met de melding dat de organisatie extern doorsturen niet toestaat (vaak met code 5.7.520).

## Alternatieven om aan te bieden

| Situatie | Alternatief |
| --- | --- |
| Verlof of ziekte | Automatisch antwoord met een collega als contact |
| Collega moet meelezen | Gedelegeerde toegang of gedeelde mailbox |
| Onderweg mail lezen | Outlook-app op de telefoon met zakelijk account |
| Tijdelijk andere ontvanger | Doorsturen naar een collega binnen de organisatie (intern is meestal toegestaan) |

## Stappen voor de servicedesk

1. Vraag wat de gebruiker wil bereiken en sinds wanneer de regel bestaat.
2. Leg uit dat het beleid zakelijke gegevens beschermt en dat het geen storing is.
3. Stel een alternatief uit de tabel voor.
4. Wil de gebruiker toch een uitzondering, leg dan een verzoek bij de beheerder of beveiligingsverantwoordelijke neer. Pas het beleid zelf niet aan.

## Veelvoorkomende fouten

- De doorstuurregel steeds opnieuw laten aanmaken, terwijl het beleid hem tegenhoudt.
- Het beleid zelf wijzigen zonder akkoord van de beveiligingsverantwoordelijke.
- Een privéadres als oplossing aanraden voor zakelijke mail.

## Controle achteraf

- Controleer dat het gekozen alternatief werkt, bijvoorbeeld door een testbericht te sturen.
- Verwijder de oude externe doorstuurregel, zodat er geen foutmeldingen meer ontstaan.
- Noteer in het ticket welk alternatief is gekozen en of een uitzondering is aangevraagd.

---
id: sd-ndr-onbestelbaarheidsbericht-lezen
title: Onbestelbaarheidsbericht (NDR) lezen: veelvoorkomende 5.x.x-codes uitleggen
category: servicedesk
subcategory: E-mail en Outlook
description: Hoe je een bounce-bericht leest en codes als 5.1.1 en 5.7.1 vertaalt naar een actie.
kind: reference
platform: Outlook / Exchange Online
difficulty: gemiddeld
tech: [Outlook, Exchange Online, SMTP]
tags: [ndr, bounce, onbestelbaar, 5.1.1, 5.7.1, smtp, statuscode, servicedesk]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een onbestelbaarheidsbericht (NDR, ook bounce genoemd) vertelt waarom een mail niet is aangekomen. Gebruikers sturen vaak alleen een schermafbeelding van de eerste regel. De servicedesk kan veel meer halen uit de statuscode en de uitleg eronder.

## Opbouw van een NDR

Een NDR bevat het adres dat faalde, een statuscode van het type `5.x.x` en een korte uitleg. Het eerste cijfer geeft de soort fout aan:

| Begin | Betekenis |
| --- | --- |
| 4.x.x | Tijdelijke fout, het systeem probeert het later opnieuw |
| 5.x.x | Blijvende fout, het bericht wordt niet opnieuw geprobeerd |

## Veelvoorkomende 5.x.x-codes

| Code | Meestal betekenis | Actie |
| --- | --- | --- |
| 5.1.1 | Ontvanger bestaat niet | Controleer het adres op typefouten, vraag het juiste adres op |
| 5.2.2 | Postvak van ontvanger is vol | Laat de afzender de ontvanger op andere wijze informeren |
| 5.7.1 | Afzender niet gemachtigd of bericht geweigerd | Controleer of het adres alleen intern bereikbaar is of dat de afzender op een blokkadelijst staat |

Een code kan per mailsysteem iets anders worden uitgelegd. Lees dus ook de tekstuele uitleg in het bericht.

## Stappen

1. Vraag de gebruiker het volledige NDR door te sturen als bijlage of de volledige tekst te plakken.
2. Noteer het adres dat faalde, de code en de uitleg.
3. Zoek het bijbehorende type in de tabel hierboven.
4. Los het adres of de rechten op en laat het bericht opnieuw verzenden.

Een gebruiker die zich door een oude automatische aanvulling laat misleiden, kan het adres uit de aanvullijst verwijderen. Selecteer in het veld Aan het adres in de lijst en druk op `Delete`.

## Veelvoorkomende fouten

- Alleen de eerste regel van het NDR lezen en de code negeren.
- Een tijdelijke fout (4.x.x) behandelen als blijvend.
- Het adres opnieuw intypen zonder de oude aanvulling te verwijderen.

## Controle achteraf

- Het opnieuw verzonden bericht komt aan en er komt geen nieuw NDR.
- De gebruiker weet hoe hij dezelfde fout de volgende keer zelf herkent.

---
id: sd-distributielijst-weigert-externe-afzender
title: Externe afzender kan niet mailen naar een distributielijst
category: servicedesk
subcategory: E-mail en Outlook
description: De instelling voor externe afzenders herkennen en een wijzigingsverzoek correct uitvragen.
kind: troubleshooting
platform: Exchange Online
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, Distributielijst]
tags: [distributielijst, externe afzender, bounce, groep, exchange online, afleverbeheer, servicedesk]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klant of leverancier mailt naar een distributielijst van de organisatie en krijgt een foutbericht terug. Collega's binnen de organisatie kunnen wel naar dezelfde lijst mailen. In dat geval staat de lijst vaak ingesteld op alleen interne afzenders.

## Herkennen

| Symptoom | Betekenis |
| --- | --- |
| Alleen externe afzenders krijgen een NDR | Lijst accepteert geen externe afzenders |
| Foutbericht noemt niet geautoriseerd of afgewezen | Afleverbeheer van de lijst |
| Ook interne afzenders mislukken | Ander probleem, bijvoorbeeld beperkte afzenderslijst |

## Stappen

1. Vraag het volledige foutbericht en het adres van de lijst op.
2. Controleer wie eigenaar van de lijst is. Alleen de eigenaar of een beheerder kan de instelling wijzigen.
3. Een beheerder bekijkt de huidige waarde met PowerShell.

```powershell safe
Get-DistributionGroup -Identity "lijst@contoso.example" | Format-List Name, RequireSenderAuthenticationEnabled
```

Staat `RequireSenderAuthenticationEnabled` op `True`, dan worden externe afzenders geweigerd. Op `False` mogen ze mailen.

4. Laat de eigenaar schriftelijk bevestigen dat externe afzenders mogen mailen. Een open lijst trekt spam aan, dus dit is een bewuste keuze.
5. De beheerder past de instelling aan.

```powershell caution
Set-DistributionGroup -Identity "lijst@contoso.example" -RequireSenderAuthenticationEnabled $false
```

De wijziging kan enige tijd duren voordat hij overal doorkomt. Gebruik het exacte adres van de lijst.

## Veelvoorkomende fouten

- De instelling wijzigen zonder akkoord van de eigenaar.
- Alle lijsten tegelijk openzetten, terwijl één lijst volstaat.
- Vergeten dat Microsoft 365-groepen en dynamische lijsten een andere instelling of een ander commando kunnen hebben.

## Controle achteraf

- Laat de externe afzender (of een testadres buiten de organisatie) een proefbericht sturen en controleer dat het aankomt.
- Noteer in het ticket wie akkoord heeft gegeven en wat er is gewijzigd.

---
id: sd-outlook-agenda-werktijden-feestdagen
title: Outlook-agenda instellen: werktijden, feestdagen en weeknummers
category: servicedesk
subcategory: E-mail en Outlook
description: Veelgevraagde agenda-instellingen die planning en beschikbaarheid voor collega's verbeteren.
kind: procedure
platform: Outlook (klassiek)
difficulty: beginner
tech: [Outlook, Agenda]
tags: [agenda, werktijd, feestdagen, weeknummers, beschikbaarheid, planningsassistent, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Collega's plannen vergaderingen met de planningsassistent. Die gebruikt de werktijden uit de agenda. Staan die verkeerd, dan krijg je uitnodigingen buiten werktijd. Dit artikel beschrijft de drie meest gevraagde instellingen.

## Instellingen in klassiek Outlook

Ga naar `Bestand`, `Opties`, `Agenda`. De namen kunnen per versie en taal licht verschillen.

| Wens | Waar |
| --- | --- |
| Werkdagen en begin- en eindtijd | Blok Werktijd: begintijd, eindtijd en de werkdagen |
| Eerste dag van de week | Blok Werktijd: eerste dag van de week |
| Weeknummers tonen | Blok Weergaveopties: optie om weeknummers in de maandweergave en datumkiezer te tonen |
| Feestdagen | Knop Feestdagen toevoegen, daarna het land aanvinken |

## Stappen

1. Open `Bestand`, `Opties`, `Agenda`.
2. Stel bij Werktijd de begin- en eindtijd in en vink de werkdagen aan. Parttimers vinken alleen hun eigen werkdagen aan.
3. Vink bij Weergaveopties de weeknummers aan als de gebruiker op weeknummer plant.
4. Kies Feestdagen toevoegen en selecteer het juiste land. Outlook zet de feestdagen als afspraken in de agenda.
5. Sluit met `OK`.

Klik daarna op een nieuwe vergadering en open de planningsassistent. Buiten de werktijd moet de tijd grijs weergegeven zijn.

## Let op

Als je Feestdagen toevoegen herhaalt, ontstaan dubbele afspraken. Laat de gebruiker het maar één keer doen. Dubbele items verwijder je in de lijstweergave van de agenda.

In de nieuwe Outlook en Outlook op het web staan dezelfde instellingen onder `Instellingen`, `Agenda`. Controleer het menu live, want de indeling verandert met updates.

## Veelvoorkomende fouten

- Werktijden alleen in een agenda-app op de telefoon aanpassen, waardoor Outlook ze niet overneemt.
- Feestdagen herhaaldelijk toevoegen.
- De tijdzone vergeten te controleren als de planning een uur afwijkt.

## Controle achteraf

- De planningsassistent toont de tijden buiten het werk als niet beschikbaar.
- Er staat per feestdag één afspraak in de agenda.

---
id: sd-outlook-categorieen-gedeelde-mailbox-team
title: Categorieën en markeringen gebruiken voor teamafhandeling in een gedeelde mailbox
category: servicedesk
subcategory: E-mail en Outlook
description: Hoe een team met categorieën bijhoudt wie welke mail oppakt in een gedeelde mailbox.
kind: procedure
platform: Outlook (klassiek) / Exchange Online
difficulty: gemiddeld
tech: [Outlook, Exchange Online, Gedeelde mailbox]
tags: [gedeelde mailbox, categorieën, markeren, teamafhandeling, status, werkafspraken, servicedesk]
wp: [B1-K1-W1, B1-K3-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Meerdere collega's lezen dezelfde gedeelde mailbox. Zonder afspraken pakken twee mensen dezelfde mail op of blijft een mail liggen. Met categorieën en markeringen maak je zichtbaar wie wat doet en wat de status is.

## Voorstel voor werkafspraken

| Hulpmiddel | Gebruik |
| --- | --- |
| Categorie met de naam van de collega | Deze persoon pakt de mail op |
| Categorie `In behandeling` | Mail is opgepakt maar nog niet klaar |
| Categorie `Wacht op klant` | Antwoord is nodig van buiten |
| Markering (vlag) op Voltooid | Mail is afgehandeld |
| Map `Afgehandeld` | Voltooide mails opruimen uit de inbox |

Kies er een paar. Te veel categorieën worden niet gebruikt.

## Stappen

1. Spreek met het team vaste namen af voor de categorieën.
2. Laat elke collega de categorieën met exact dezelfde naam aanmaken. Klik met rechts op een mail, kies `Categoriseren` en daarna `Alle categorieën`.
3. Laat een collega de mail categoriseren voordat hij begint met het antwoord.
4. Laat de collega de categorie `In behandeling` toepassen en daarna `Voltooid` markeren als het klaar is.
5. Pas de weergave aan met `Beeld`, `Weergave-instellingen`, zodat de categoriekolom zichtbaar is of sorteer op categorie.

## Let op

De categorie wordt op het bericht opgeslagen, zodat iedereen hem ziet. De kleur en de lijst met namen komen uit de eigen categorielijst van elke gebruiker. Heet een categorie bij de ene collega anders, dan wordt hij bij anderen mogelijk zonder kleur getoond. Test dit met twee collega's voordat je het team laat starten.

## Veelvoorkomende fouten

- Categorieën met verschillende spelling per collega.
- Mails verplaatsen naar eigen mappen, waardoor de rest niets ziet.
- Geen afspraak wie `Wacht op klant` weer opvolgt.

## Controle achteraf

- Een tweede collega ziet dezelfde categorie op een gemarkeerd bericht.
- Na een week staan er geen mails zonder categorie die al zijn opgepakt.

---
id: sd-outlook-weergave-opnieuw-instellen
title: Outlook-weergave rommelig of kolommen verdwenen: weergave opnieuw instellen
category: servicedesk
subcategory: E-mail en Outlook
description: Hoe je gesprekweergave, kolommen en leesvenster terugzet naar de standaard.
kind: troubleshooting
platform: Outlook (klassiek)
difficulty: beginner
tech: [Outlook, Weergave]
tags: [weergave, kolommen, leesvenster, gesprekken, cleanviews, indeling, servicedesk]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat Outlook er opeens anders uitziet: kolommen zijn weg, mails staan gegroepeerd of het leesvenster ontbreekt. Meestal is een weergave-instelling per ongeluk gewijzigd. Dit herstel je zonder het profiel opnieuw aan te maken.

## Symptomen en oplossing

| Symptoom | Oplossing |
| --- | --- |
| Kolommen verdwenen of verkeerd | Weergave-instellingen, Kolommen |
| Mails gegroepeerd per gesprek | Optie Als gesprekken weergeven uitzetten |
| Geen leesvenster | Beeld, Leesvenster, Rechts of Onder |
| Alles rommelig in één map | Weergave opnieuw instellen |

## Stappen

1. Open de map met het probleem.
2. Klik op `Beeld` en kies `Weergave opnieuw instellen`. Dit zet alleen de huidige map terug naar de standaard.
3. Controleer de kolommen via `Beeld`, `Weergave-instellingen`, `Kolommen` en voeg `Van`, `Onderwerp` en `Ontvangen` toe.
4. Zet bij `Beeld` de optie `Als gesprekken weergeven` uit als de gebruiker een lijst per bericht wil.
5. Kies bij `Leesvenster` de gewenste positie.

Helpt dat niet voor alle mappen, dan kan een beheerder of ervaren gebruiker de standaardweergaven van alle mappen terugzetten.

```text caution
outlook.exe /cleanviews
```

Dit commando (uit `Win + R`, met Outlook gesloten) zet alle standaardweergaven terug en verwijdert zelf gemaakte weergaven. Kondig dat vooraf aan.

## Let op

In de nieuwe Outlook en Outlook op het web staan weergave-instellingen onder `Instellingen`, `Mail`, `Indeling`. De opties daar zijn niet gelijk aan klassiek Outlook.

## Veelvoorkomende fouten

- `/cleanviews` gebruiken zonder te weten dat eigen weergaven verdwijnen.
- Het hele Outlook-profiel opnieuw aanmaken voor een weergaveprobleem.

## Controle achteraf

- De gebruiker ziet de kolommen en het leesvenster zoals bedoeld.
- Het herstel geldt ook na het sluiten en opnieuw openen van Outlook.

---
id: sd-vergaderverzoek-reacties-bijhouden
title: Reacties op een vergaderverzoek bijhouden en deelnemers volgen in Outlook
category: servicedesk
subcategory: E-mail en Outlook
description: Waar de organisator ziet wie heeft geaccepteerd en waarom reacties soms ontbreken.
kind: troubleshooting
platform: Outlook (klassiek)
difficulty: gemiddeld
tech: [Outlook, Agenda, Vergaderverzoek]
tags: [vergaderverzoek, reacties, bijhouden, organisator, accepteren, uitnodiging, servicedesk]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een organisator wil weten wie een vergadering heeft geaccepteerd, maar ziet geen overzicht of mist reacties. Dit artikel laat zien waar het overzicht staat en wat reacties tegenhoudt.

## Overzicht van reacties bekijken

1. Open de vergadering vanuit je eigen agenda. Je moet de organisator zijn.
2. Klik op het tabblad `Vergadering` op `Bijhouden`.
3. Per deelnemer staat nu de reactie: geaccepteerd, voorlopig, geweigerd of geen reactie.

Dubbelklik op de vergadering in de agenda om hem te openen. Een uitnodiging in de agenda van een deelnemer heeft dit overzicht niet.

## Waarom reacties ontbreken

| Oorzaak | Uitleg |
| --- | --- |
| Deelnemer reageert niet | Hij heeft de uitnodiging nog niet beantwoord |
| Antwoord niet verzonden | Deelnemer koos accepteren zonder een reactie te sturen |
| Externe deelnemer | Andere mailomgevingen sturen niet altijd een bruikbare reactie terug |
| Verwerking staat uit | Automatisch verwerken van antwoorden is uitgezet |
| Oorspronkelijke vergadering is verwijderd | Reacties kunnen niet meer worden gekoppeld |
| Reacties gaan naar een gemachtigde | De reactie komt bij een assistent aan |

## Stappen om de verwerking te controleren

1. Ga naar `Bestand`, `Opties`, `E-mail`.
2. Zoek de sectie `Bijhouden`.
3. Controleer dat de optie om verzoeken en antwoorden voor vergaderingen automatisch te verwerken is aangevinkt.

## Veelvoorkomende fouten

- De vergadering uit de eigen agenda verwijderen, waardoor het bijhouden stopt.
- De uitnodiging van een deelnemer controleren in plaats van die van de organisator.
- Een nieuwe uitnodiging sturen, wat tot dubbele afspraken leidt. Gebruik liever `Bijwerken`.

## Controle achteraf

- Bij `Bijhouden` verschijnen nieuwe reacties zodra deelnemers reageren.
- De organisator weet welke deelnemers nog geen reactie hebben gegeven en kan ze rechtstreeks vragen.

---
id: sd-terugkerende-vergadering-vertrokken-organisator
title: Terugkerende vergadering van een vertrokken organisator overnemen
category: servicedesk
subcategory: Microsoft Teams
description: Waarom een reeks niet over te dragen is en hoe je een nieuwe reeks netjes opzet.
kind: procedure
platform: Outlook / Microsoft Teams
difficulty: gemiddeld
tech: [Outlook, Microsoft Teams, Exchange Online, PowerShell]
tags: [terugkerende vergadering, organisator, vertrokken medewerker, reeks, teams-vergadering, uitnodiging, servicedesk]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een medewerker verlaat de organisatie, maar zijn terugkerende vergadering staat nog in de agenda van het team. Niemand kan hem wijzigen. Dit komt doordat alleen de organisator een vergaderreeks kan wijzigen, en de organisator kun je niet overdragen.

## Wat niet kan

| Wens | Mogelijk? |
| --- | --- |
| Organisator van een bestaande reeks wijzigen | Nee |
| Reeks laten wijzigen door een deelnemer | Nee |
| Nieuwe reeks maken met dezelfde deelnemers | Ja |
| Oude reeks laten annuleren | Ja, via de organisator of een beheerder |

Ook de Teams-vergaderlink hangt aan de organisator. Wordt het account verwijderd, dan kan de link stoppen met werken.

## Stappen

1. Noteer van de oude reeks titel, tijden, herhaling, deelnemers, agenda en bijlagen.
2. Laat de nieuwe organisator een nieuwe reeks aanmaken met dezelfde gegevens en een nieuwe Teams-vergaderlink.
3. Stuur de deelnemers een korte uitleg dat de oude reeks vervalt.
4. Annuleer de oude reeks. Heeft niemand toegang tot de agenda van de organisator, dan kan een beheerder dit doen voor vergaderingen die het account organiseerde.

```powershell caution
# Verstuurt annuleringen naar alle deelnemers van vergaderingen die dit account organiseert
Remove-CalendarEvents -Identity "oud.medewerker@contoso.example" -CancelOrganizedMeetings -QueryStartDate 2026-12-15 -QueryWindowInDays 365
```

Voer dit pas uit als de nieuwe reeks klaar staat, en alleen met toestemming van de beheerder. Controleer de datums en het venster, want het annuleert alle vergaderingen die in die periode vallen.

## Veelvoorkomende fouten

- De oude reeks annuleren voordat de nieuwe is verzonden.
- Vergeten de vergaderopname- of chatgeschiedenis te bewaren die aan de oude vergadering hangt.
- Deelnemers niet informeren, waardoor ze beide reeksen blijven zien.

## Controle achteraf

- De nieuwe reeks staat in de agenda van de deelnemers en de Teams-link opent.
- De oude reeks is verdwenen uit de agenda's.
- Het ticket bevat de nieuwe organisator en de datum van de overgang.

---
id: sd-teams-inbellen-telefonisch-deelnemen
title: Telefonisch inbellen in een Teams-vergadering ondersteunen
category: servicedesk
subcategory: Microsoft Teams
description: Uitleg over inbelnummer, conferentie-ID en waarom het inbelblok soms ontbreekt.
kind: procedure
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams, Audioconferencing]
tags: [teams, inbellen, telefoon, conferentie-id, audioconferencing, vergadering, servicedesk]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een deelnemer zit in de auto of heeft geen internet en wil per telefoon in een Teams-vergadering. Dat kan als de vergadering een inbelnummer heeft. Dit artikel helpt de gebruiker en de organisator.

## Wat de uitnodiging moet bevatten

| Onderdeel | Uitleg |
| --- | --- |
| Inbelnummer | Telefoonnummer, vaak met een lokaal nummer |
| Conferentie-ID | Cijfercode die bij de vergadering hoort |
| Blok Inbellen via telefoon | Staat in de uitnodiging onder de deelnamelink |

## Stappen voor de deelnemer

1. Bel het inbelnummer uit de uitnodiging.
2. Voer het conferentie-ID in als daarom wordt gevraagd en sluit af met `#`.
3. Wacht tot je in de vergadering komt. Zit je in een lobby, dan laat de organisator je toe.

Tijdens het gesprek zet je het geluid aan of uit met `*6`. Met `*1` hoor je het menu met de beschikbare opdrachten.

## Het inbelblok ontbreekt

Het blok verschijnt alleen als de organisator het mogelijk heeft. Controleer in volgorde:

1. Heeft de organisator een licentie voor audioconferencing? Zonder licentie ontbreekt het inbelblok vaak.
2. Is de vergadering aangemaakt als Teams-vergadering en niet als gewone afspraak?
3. Is de uitnodiging gemaakt vóór de licentie werd toegewezen? Maak dan een nieuwe uitnodiging.
4. Laat een beheerder de instellingen voor audioconferencing in het Teams-beheercentrum controleren.

## Veelvoorkomende fouten

- De deelnemer belt een nummer uit een andere uitnodiging, met een ander ID.
- Het `#` vergeten na het conferentie-ID.
- Een organisator zonder licentie toch een inbelblok beloven.

## Controle achteraf

- De deelnemer is in de vergadering te horen en kan mee luisteren.
- Een nieuwe uitnodiging van de organisator bevat het inbelnummer en het conferentie-ID.
