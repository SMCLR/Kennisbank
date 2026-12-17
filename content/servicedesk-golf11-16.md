---
id: sd-office-updatekanaal-nieuwe-functies
title: Office-functie ontbreekt of verschijnt plots: updatekanalen uitleggen
category: servicedesk
subcategory: Office
description: Legt uit waarom collega's verschillende Office-functies zien door versies en updatekanalen.
kind: troubleshooting
platform: Microsoft 365 Apps
difficulty: gemiddeld
tech: [Microsoft 365 Apps, Updatekanaal]
tags: [office, updatekanaal, versie, nieuwe functie, microsoft 365]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat een collega een knop of functie in Word of Excel heeft die op de eigen computer ontbreekt. Meestal is er geen storing: de twee computers draaien een andere versie of zitten op een ander updatekanaal. Dit artikel helpt je dat vast te stellen en uit te leggen.

## Wat bepaalt welke functies je ziet

| Factor | Uitleg |
| --- | --- |
| Updatekanaal | Het kanaal bepaalt hoe snel nieuwe functies binnenkomen. Het Current Channel krijgt functies het eerst, de Enterprise-kanalen volgen later en stabieler. |
| Versie en build | Een nieuwe functie zit pas in een bepaalde buildversie. |
| Licentie | Niet elke functie zit in elk abonnement. |
| Beleid van de beheerder | Beheerders kiezen centraal het kanaal en kunnen functies uitzetten. |

## Stappen

1. Open een Office-app, ga naar Bestand en kies Account.
2. Noteer onder Info over de app het versie- en buildnummer en het genoemde updatekanaal.
3. Vraag hetzelfde aan de collega die de functie wel heeft en vergelijk.
4. Kies op de computer zonder de functie bij Bestand, Account, Update-opties de optie Nu bijwerken. Beheerde computers kunnen dit geblokkeerd hebben.
5. Is de versie gelijk en ontbreekt de functie nog steeds, controleer dan de licentie en of de functie nog wordt uitgerold. Sommige functies komen gefaseerd binnen.

## Uitleg aan de gebruiker

- Een ander updatekanaal is een bewuste keuze van de organisatie, geen fout.
- De functie verschijnt vanzelf zodra het eigen kanaal de bijbehorende versie krijgt.
- Verandert er na een update plots iets in het lint, dan gaat het meestal om een nieuwe versie, niet om een instelling die verloren is gegaan.

## Wanneer escaleren

Escaleer naar applicatiebeheer als de gebruiker een functie zakelijk nodig heeft en het kanaal moet wijzigen, of als meerdere gebruikers zonder reden op een verouderde versie blijven. Vermeld in het ticket het versienummer, het kanaal en een voorbeeld van een computer waar het wel werkt.

## Controle achteraf

- Het versie- en kanaalverschil is vastgelegd in het ticket.
- De gebruiker weet waarom de functie ontbreekt of verschijnt.
- Een verzoek om een ander kanaal is bij het juiste team neergelegd.
---
id: sd-m365-apps-privecomputer-installeren
title: Microsoft 365 Apps installeren op een privécomputer: licentie en apparaatlimiet
category: servicedesk
subcategory: Office
description: Legt uit of een medewerker Office thuis mag installeren en hoe oude installaties worden afgemeld.
kind: procedure
platform: Microsoft 365 Apps
difficulty: beginner
tech: [Microsoft 365 Apps, Licenties]
tags: [office, licentie, privécomputer, apparaatlimiet, installatie]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers vragen regelmatig of ze Office op hun eigen laptop mogen installeren. Het antwoord hangt af van het type licentie en het beleid van de organisatie. Met dit artikel geef je een correct antwoord en help je bij de installatie of het afmelden van oude apparaten.

## Eerst vaststellen

| Vraag | Waarom het uitmaakt |
| --- | --- |
| Welke licentie heeft de medewerker? | Sommige licenties bevatten alleen webversies en mobiele apps, geen installeerbare desktop-apps. |
| Staat privégebruik in het beleid? | De organisatie mag installatie op privéapparaten verbieden. |
| Hoeveel apparaten zijn al in gebruik? | Per gebruiker geldt een limiet aan installaties op pc's of Macs, tablets en telefoons. De exacte aantallen staan in de licentievoorwaarden. |
| Is het privéapparaat beveiligd? | Zakelijke gegevens horen niet op een apparaat zonder actuele updates en schermvergrendeling. |

## Stappen

1. Controleer de licentie van de gebruiker in het beheerportaal of vraag het aan de licentiebeheerder.
2. Is installatie toegestaan, laat de gebruiker inloggen op de Microsoft 365-portal met het werkaccount en bij de installatieopties de desktop-apps kiezen.
3. Staat de limiet vol, laat de gebruiker in de eigen accountpagina bij Apparaten of Installaties een oud apparaat afmelden.
4. Controleer na installatie in een Office-app via Bestand, Account of de app is geactiveerd met het werkaccount.
5. Leg in het ticket vast op welk type apparaat is geïnstalleerd.

## Let op

- Bij vertrek van de medewerker vervalt de licentie en stoppen de apps met werken. Maak dit duidelijk bij uitgifte.
- Gaat het om een privéabonnement van de gebruiker zelf, dan is dit geen zaak van de servicedesk.
- Installeer nooit met een gedeeld account of een account van een collega.

## Controle achteraf

- De licentie bevat de desktop-apps en het beleid staat installatie toe.
- Het aantal actieve apparaten blijft onder de limiet.
- Oude of vervangen apparaten zijn afgemeld.
---
id: sd-windows-hulp-vragen-probleemoplossers
title: De app Hulp vragen en ingebouwde probleemoplossers van Windows gebruiken
category: servicedesk
subcategory: Werkplek
description: Laat zien hoe gebruikers zelf eerste stappen zetten met de ingebouwde hulpmiddelen van Windows.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Probleemoplosser]
tags: [windows, hulp vragen, probleemoplosser, zelfhulp, servicedesk]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows heeft hulpmiddelen waarmee gebruikers veelvoorkomende problemen zelf kunnen onderzoeken. Als servicedeskmedewerker wijs je hier aan het begin van een gesprek op, of gebruik je ze zelf om snel een eerste indruk te krijgen.

## De app Hulp vragen

De app heet in de Nederlandse interface Hulp vragen (in het Engels Get Help). Zoek hem via het Startmenu. Hij beantwoordt vragen over Windows en Microsoft-producten en kan een probleemoplosser starten. Op beheerde computers kan de app ontbreken of beperkt zijn. Volg dan de interne zelfservicepagina.

## Ingebouwde probleemoplossers

Open Instellingen en ga naar Systeem, Problemen oplossen en kies Andere probleemoplossers. Het aanbod verschilt per Windows-versie. Veelgebruikt:

| Probleem | Probleemoplosser |
| --- | --- |
| Geen internet | Netwerkadapter of Internetverbindingen |
| Geen geluid | Audio afspelen |
| Printer werkt niet | Printer |
| Windows Update loopt vast | Windows Update |

## Stappen

1. Vraag de gebruiker wat er precies mis is en sinds wanneer.
2. Start de bijpassende probleemoplosser en laat de gebruiker de uitkomst voorlezen.
3. Werkt het niet, controleer dan systeembestanden. Open PowerShell als beheerder, alleen als je hiervoor rechten hebt:

```powershell
sfc /scannow
DISM /Online /Cleanup-Image /RestoreHealth
```

4. Noteer in het ticket welke probleemoplosser is gedraaid en wat het resultaat was.
5. Los het probleem niet op, escaleer dan met die informatie, zodat de tweede lijn niet opnieuw begint.

## Let op

- Een probleemoplosser verhelpt alleen bekende, standaard oorzaken. Een melding als er is geen probleem gevonden betekent niet dat er niets aan de hand is.
- Laat gebruikers geen instellingen wijzigen die centraal beheerd worden.

## Controle achteraf

- De gebruiker weet waar hij de hulpmiddelen vindt.
- De uitkomst van de probleemoplosser staat in het ticket.
- Bij escalatie is vastgelegd wat al geprobeerd is.
---
id: sd-scherm-vergrendelt-te-snel-beleid
title: Scherm vergrendelt te snel: vergrendelingsbeleid en dynamische vergrendeling uitleggen
category: servicedesk
subcategory: Werkplek
description: Legt uit waarom de vergrendeltijd centraal is ingesteld en welke instellingen de gebruiker zelf heeft.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Groepsbeleid]
tags: [schermvergrendeling, time-out, dynamische vergrendeling, groepsbeleid, beveiliging]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers klagen dat hun scherm te snel vergrendelt, bijvoorbeeld tijdens het lezen of een presentatie. Vaak is dat bewust beleid. Dit artikel helpt je onderscheid te maken tussen een centrale instelling en een instelling die de gebruiker zelf kan aanpassen.

## Welke instellingen spelen mee

| Instelling | Waar | Wie beheert |
| --- | --- | --- |
| Beleid voor inactiviteit van het apparaat | Groepsbeleid of Intune, bijvoorbeeld Interactive logon: Machine inactivity limit | Beheerder |
| Schermbeveiliging met wachtwoord | Groepsbeleid onder Persoonlijke instellingen | Beheerder |
| Scherm uitschakelen en slaapstand | Instellingen, Systeem, Aan/uit en batterij, Scherm en slaapstand | Meestal gebruiker |
| Dynamische vergrendeling | Instellingen, Accounts, Aanmeldingsopties | Gebruiker |

## Stappen

1. Vraag of het scherm vergrendelt of alleen uitgaat. Bij vergrendelen is een wachtwoord of pincode nodig, bij uitgaan niet.
2. Controleer onder Scherm en slaapstand de time-outs en pas ze aan als dat is toegestaan.
3. Kijk in de opdrachtprompt welke beleidsregels actief zijn:

```text
gpresult /r
```

4. Staat er een beleid dat de vergrendeltijd instelt, dan kan de gebruiker dit niet zelf verlengen. Verwijs naar het beveiligingsbeleid.
5. Dynamische vergrendeling vergrendelt de pc als een gekoppelde telefoon via Bluetooth buiten bereik komt. Staat deze aan, dan kan een telefoon met slechte verbinding de oorzaak zijn. De gebruiker kan de functie uitzetten bij Aanmeldingsopties.

## Uitleg aan de gebruiker

- Een korte vergrendeltijd beschermt gegevens als iemand even wegloopt.
- Handmatig vergrendelen kan altijd met de Windows-toets en L.
- Voor presentaties kan een uitzondering via beheer worden aangevraagd, niet via een eigen workaround.

## Controle achteraf

- Het is duidelijk of de time-out door beleid of door de gebruiker is ingesteld.
- Er is geen beveiligingsinstelling omzeild.
- Een verzoek om uitzondering ligt bij het juiste team.
---
id: sd-verkenner-bestanden-terugvinden
title: Bestanden terugvinden in Verkenner: zoeken op datum, type en recente bestanden
category: servicedesk
subcategory: Werkplek
description: Geeft praktische zoekfilters en snelle toegang om kwijtgeraakte bestanden te vinden.
kind: procedure
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Verkenner]
tags: [verkenner, zoeken, bestanden, recente bestanden, filters]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel meldingen over kwijtgeraakte bestanden blijken bestanden te zijn die op een andere plek staan. Met de juiste zoekfilters help je de gebruiker razendsnel verder, zonder meteen een herstelactie te starten.

## Eerst de eenvoudige plekken

1. Open Verkenner en kijk onder Startpagina bij de lijst Recent. Daar staan onlangs geopende bestanden.
2. Controleer de Prullenbak op het bureaublad.
3. Kijk in de Office-app onder Bestand, Openen, Recent, vooral bij niet-opgeslagen documenten.
4. Bij OneDrive: controleer ook de online prullenbak via de browser.

## Zoeken in Verkenner

Open de map waarin je wilt zoeken, klik in het zoekvak rechtsboven en typ een deel van de bestandsnaam. Zoek je in een map, dan worden ook submappen doorzocht. Met filters beperk je de resultaten.

| Doel | Voorbeeld |
| --- | --- |
| Alleen een bestandstype | Zoek op de extensie, bijvoorbeeld *.xlsx |
| Op wijzigingsdatum | Gebruik de knop Zoekopties of filter Datum gewijzigd |
| Op grootte | Gebruik het filter Grootte |
| Op soort | Gebruik het filter Soort, bijvoorbeeld Document of Afbeelding |

Let op: de zoekoperatoren die je zelf kunt typen, zoals datemodified: of kind:, verschillen per taal van Windows. Op een Nederlandse Windows gebruik je liever de knoppen onder Zoekopties.

## Als het bestand niet verschijnt

- Zoek in Alle submappen, niet alleen in de huidige map.
- Controleer of de map is geïndexeerd. Niet-geïndexeerde plekken, zoals sommige netwerkmappen, worden trager of niet doorzocht.
- Vraag naar de vermoedelijke naam, de datum en de applicatie. Dat helpt bij het kiezen van een filter.
- Een netwerkmap doorzoek je bij voorkeur vanuit de bijbehorende map zelf.

## Controle achteraf

- Het bestand is teruggevonden of er is bevestigd dat het niet meer bestaat.
- Bij een verwijderd bestand is een herstelverzoek via back-up of versiegeschiedenis gestart.
- De gebruiker weet hoe hij de zoekfilters zelf gebruikt.
---
id: sd-oude-applicatie-windows-11-compatibiliteit
title: Oude bedrijfsapplicatie werkt niet op Windows 11: compatibiliteitsmodus en escalatie
category: servicedesk
subcategory: Applicaties
description: Eerste stappen met compatibiliteitsinstellingen en wanneer je doorzet naar applicatiebeheer.
kind: troubleshooting
platform: Windows 11
difficulty: gemiddeld
tech: [Windows 11, Compatibiliteit]
tags: [compatibiliteitsmodus, oude applicatie, windows 11, applicatiebeheer, escalatie]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een overstap naar Windows 11 werkt een oud bedrijfsprogramma soms niet meer. Dit artikel beschrijft de eerste stappen die je als servicedeskmedewerker kunt zetten en wanneer je dit moet overdragen aan applicatiebeheer.

## Eerste stappen

1. Noteer de naam en versie van de applicatie, de exacte foutmelding en of het programma ooit onder Windows 10 werkte.
2. Klik met de rechtermuisknop op het programmabestand of de snelkoppeling en kies Eigenschappen. Open het tabblad Compatibiliteit.
3. Kies Compatibiliteitsproblemen oplossen en laat Windows een aanbeveling doen, of stel handmatig een oudere Windows-versie in bij Dit programma uitvoeren in compatibiliteitsmodus voor.
4. Probeer eventueel Dit programma uitvoeren als beheerder, alleen als het beleid dit toestaat.
5. Bij schermproblemen op moderne beeldschermen: kies Instellingen voor hoge dpi wijzigen en test de opties voor schaalgedrag.
6. Test na elke wijziging één ding tegelijk, zodat je weet wat hielp.

## Wat compatibiliteitsmodus niet oplost

| Situatie | Uitleg |
| --- | --- |
| 16-bits programma | Draait niet op 64-bits Windows. |
| Oude stuurprogramma's of hardwaresleutels | Vereisen een stuurprogramma voor Windows 11. |
| Afhankelijkheid van een oude component of database | Vraagt aanpassing van de installatie. |
| Webapplicatie voor een oude browser | Zie het artikel over IE-modus in Edge. |

## Wanneer escaleren

Escaleer naar applicatiebeheer bij een zakelijk kritiek programma, bij een foutmelding die bij leverancierssoftware hoort, of als de modus niet helpt. Geef mee: applicatienaam en versie, Windows-build, de geprobeerde compatibiliteitsopties, de foutmelding en eventuele meldingen in het logboek Toepassing van de Logboeken.

## Let op

- Zet geen beveiligingsfuncties uit om een oud programma te laten werken.
- Installeer geen onbekende patches van internet.

## Controle achteraf

- De geprobeerde instellingen zijn per stap vastgelegd.
- De applicatie werkt of de escalatie bevat alle gegevens.
- Gebruikers is een tijdelijke werkwijze of alternatief genoemd.
---
id: sd-edge-ie-modus-oude-webapplicatie
title: Oude webapplicatie vraagt om Internet Explorer: IE-modus in Edge uitleggen
category: servicedesk
subcategory: Applicaties
description: Legt uit hoe IE-modus werkt en waarom een site op de centrale lijst moet staan.
kind: concept
platform: Microsoft Edge
difficulty: gemiddeld
tech: [Microsoft Edge, IE-modus]
tags: [edge, ie-modus, internet explorer, webapplicatie, sitelijst]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige oude intranet- en leveranciersapplicaties werken alleen in Internet Explorer. De losse Internet Explorer 11-app is niet meer beschikbaar. Voor deze sites bestaat de IE-modus in Microsoft Edge. Dit artikel legt uit hoe dat werkt, zodat je gebruikers goed kunt voorlichten.

## Hoe IE-modus werkt

IE-modus laat Edge een pagina in een tabblad weergeven met de oude weergave-engine van Internet Explorer. Het tabblad toont daarvoor een eigen pictogram. De rest van de browser blijft modern.

| Onderdeel | Uitleg |
| --- | --- |
| Sitelijst | Een centrale lijst met sites die in IE-modus openen. Beheerders stellen deze in via beleid. |
| Beleid | De beheerder zet Internet Explorer-integratie aan en wijst naar de sitelijst. |
| Handmatig herladen | Alleen mogelijk als de organisatie dat toestaat. |

## Stappen bij een melding

1. Vraag de exacte webadres en de foutmelding of het gedrag.
2. Open in Edge het adres edge://compat om te zien welke compatibiliteitsgegevens van toepassing zijn. Met edge://compat/enterprise bekijk je de sitelijst die Edge van de beheerder heeft ontvangen.
3. Staat de site op de lijst, maar opent hij niet goed, vraag dan of Edge is bijgewerkt en of de browser opnieuw is gestart.
4. Staat de site niet op de lijst, dien dan een verzoek in bij applicatiebeheer met adres, doel en eigenaar van de applicatie. Gebruikers kunnen dit niet zelf oplossen.
5. Is herladen in IE-modus toegestaan, kies in het menu van Edge de optie Opnieuw laden in Internet Explorer-modus.

## Uitleg aan de gebruiker

- IE-modus is een tijdelijke oplossing voor oude systemen, geen gewone browser.
- Voeg geen onbekende sites toe aan de lijst. Dit brengt risico's mee.
- De leverancier moet uiteindelijk een moderne versie leveren.

## Controle achteraf

- De site staat, indien nodig, op de centrale sitelijst.
- De gebruiker kan de applicatie openen en gebruiken.
- De applicatie is gemeld voor vervanging of aanpassing op termijn.
---
id: sd-randapparatuur-aanvragen-uitgeven
title: Randapparatuur aanvragen en uitgeven: headset, muis, toetsenbord en extra monitor
category: servicedesk
subcategory: Hardware
description: Beschrijft standaardpakket, goedkeuring en registratie bij de uitgifte van randapparatuur.
kind: procedure
platform: Servicedesk
difficulty: beginner
tech: [Assetbeheer, Servicedesk]
tags: [randapparatuur, headset, monitor, uitgifte, assetregistratie]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Servicedeskpraktijk | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers vragen om een headset, muis of tweede monitor. Met een vaste werkwijze voorkom je discussie, zorg je dat alles geregistreerd is en weet de gebruiker wat hij mag verwachten.

## Standaard en uitzondering

| Soort | Meestal | Goedkeuring |
| --- | --- | --- |
| Muis en toetsenbord | Standaardpakket bij de werkplek | Niet nodig |
| Headset | Standaard voor wie veel belt of vergadert | Meestal niet, volgens beleid |
| Extra monitor | Afhankelijk van functie en werkplek | Leidinggevende of beleid |
| Bijzondere uitvoeringen, zoals ergonomische toetsenborden | Bij medische of ergonomische indicatie | Leidinggevende en arbo-advies |

Welke regels gelden, staat in het eigen werkplekbeleid.

## Stappen

1. Registreer het verzoek als serviceverzoek in het ticketsysteem, met naam, locatie en reden.
2. Controleer het standaardpakket en de voorraad.
3. Vraag zo nodig om goedkeuring van de leidinggevende en leg die vast in het ticket.
4. Maak het apparaat gereed: uitpakken, controleren op schade, bij een headset de aansluiting testen.
5. Leg uitgifte vast in de assetregistratie: serienummer of asset-tag, datum, gebruiker en locatie.
6. Laat de gebruiker de ontvangst bevestigen en test samen of alles werkt.
7. Sluit het ticket pas na bevestiging.

## Bij terugname of defect

- Registreer retour of vervanging met datum en reden.
- Defecte apparatuur gaat naar de afgesproken stroom, niet in een la.
- Losse randapparatuur zoals muizen en headsets bevat geen gegevens en hoeft niet gewist te worden.

## Controle achteraf

- Het verzoek en de goedkeuring staan in het ticket.
- Het apparaat staat op naam in de assetregistratie.
- De gebruiker heeft ontvangst bevestigd en de apparatuur werkt.
---
id: sd-werkplek-hardware-veilig-reinigen
title: Laptop, toetsenbord en headset veilig reinigen zonder schade
category: servicedesk
subcategory: Hardware
description: Zegt welke middelen wel en niet geschikt zijn voor het schoonmaken van IT-apparatuur.
kind: reference
platform: Hardware
difficulty: beginner
tech: [Hardware, Onderhoud]
tags: [reinigen, laptop, toetsenbord, headset, hygiëne]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Fabrikantrichtlijnen | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij gedeelde werkplekken en hygiënemaatregelen vragen gebruikers hoe ze hun apparatuur schoonmaken. Verkeerde middelen beschadigen schermen, coatings en kunststof. Dit artikel geeft algemene richtlijnen. De handleiding van de fabrikant gaat altijd voor.

## Voorbereiding

1. Schakel het apparaat uit en haal de netstroom en accessoires los.
2. Bij een laptop met verwijderbare accu geldt: haal die er alleen uit als de fabrikant dat aangeeft.
3. Gebruik een zachte, pluisvrije doek, bij voorkeur microvezel.
4. Breng vloeistof nooit rechtstreeks aan op het apparaat. Doe het op de doek.

## Wat wel en niet

| Onderdeel | Geschikt | Niet gebruiken |
| --- | --- | --- |
| Beeldscherm | Droge of licht bevochtigde microvezeldoek | Agressieve schoonmaakmiddelen, aceton, ammoniak, ruwe doeken |
| Behuizing en toetsenbord | Licht vochtige doek, zo nodig een desinfecterend doekje dat de fabrikant toestaat | Bleekmiddel, sprays direct op het apparaat |
| Toetsen | Zachte borstel of persluchtspray voorzichtig | Natte doek die tussen de toetsen loopt |
| Headset en oorkussens | Doekje volgens fabrikantadvies | Onderdompelen, sterke middelen |
| Poorten en ventilatie | Blijven buiten bereik van vloeistof | Spuiten of blazen met te hoge druk |

Veel fabrikanten noemen een mengsel van isopropylalcohol van rond 70 procent als toegestaan voor harde oppervlakken. Controleer dit in de handleiding, want coatings van sommige schermen kunnen schade oplopen.

## Bij vloeistofschade

Zet het apparaat direct uit, haal het van de stroom, draai het voorzichtig ondersteboven en meld het bij de servicedesk. Gebruik geen föhn of oven en start het apparaat niet opnieuw.

## Voor gedeelde apparatuur

Stel een vast moment in waarop headsets en toetsenborden worden gereinigd en leg vast wie dit doet.

## Controle achteraf

- Apparaat is droog en werkt na het reinigen.
- Er zijn alleen middelen gebruikt die de fabrikant toestaat.
- Gebruikers kennen de regels voor gedeelde apparatuur.
---
id: sd-scan-naar-map-werkt-niet
title: Scan-naar-map op een multifunctional werkt niet: pad, rechten en SMB-versie
category: servicedesk
subcategory: Printen en scannen
description: Diagnose voor het geval scans niet in de netwerkmap aankomen.
kind: troubleshooting
platform: Windows Server
difficulty: gemiddeld
tech: [SMB, Multifunctional]
tags: [scan naar map, smb, multifunctional, netwerkmap, rechten]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een multifunctional kan documenten rechtstreeks naar een netwerkmap scannen. Als dat stopt of nooit werkte, ligt het vrijwel altijd aan het pad, de rechten of de SMB-versie. Dit artikel geeft een volgorde om de oorzaak te vinden.

## Veelvoorkomende oorzaken

| Oorzaak | Verschijnsel |
| --- | --- |
| Verkeerd pad of servernaam | De printer meldt dat de map niet bereikbaar is. |
| Wachtwoord of account verlopen | De printer meldt een aanmeldfout. |
| Rechten ontbreken | Verbinden lukt, schrijven niet. |
| Oude SMB-versie | Oudere printers gebruiken SMB1, dat op moderne systemen is uitgeschakeld. |
| Firewall | Poort 445 wordt geblokkeerd. |

## Stappen

1. Controleer in de printerinstellingen het pad, de servernaam of het IP-adres, de sharenaam en het gebruikte account. Gebruik op de printer nooit een persoonlijk account.
2. Controleer de bereikbaarheid vanaf een computer in hetzelfde netwerk:

```powershell
Test-NetConnection -ComputerName bestandsserver -Port 445
```

3. Controleer op de bestandsserver of de share bestaat en wie schrijfrechten heeft:

```powershell
Get-SmbShare -Name Scans
Get-SmbShareAccess -Name Scans
```

4. Controleer ook de NTFS-rechten op de map. Het serviceaccount van de printer heeft schrijfrechten nodig op zowel de share als de map.
5. Is het wachtwoord van het serviceaccount gewijzigd of verlopen, voer dan op de printer het nieuwe <wachtwoord> in via de beheerinterface.
6. Controleer de SMB-versies op de server:

```powershell
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol, EnableSMB2Protocol
```

7. Ondersteunt de printer alleen SMB1, dan is een firmware-update de eerste keuze. Schakel SMB1 niet zomaar weer in, want dat is een beveiligingsrisico. Recente Windows-versies stellen bovendien strengere eisen, zoals ondertekening, die oudere printers niet halen.

## Let op

Test na elke wijziging met één scan. Bevestig bij de leverancier welke SMB-versie en welke instellingen het model ondersteunt.

## Controle achteraf

- Een testscan komt aan in de juiste map.
- Het serviceaccount is een apart account met alleen de nodige rechten.
- Wijzigingen aan pad, account of firmware staan in het ticket.
