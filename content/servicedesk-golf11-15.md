---
id: sd-gedeeld-met-mij-bestanden-terugvinden
title: Gedeelde bestanden terugvinden via Gedeeld met mij en de Microsoft 365-startpagina
category: servicedesk
subcategory: OneDrive en SharePoint
description: Legt uit waar gebruikers bestanden vinden die collega's met hen hebben gedeeld.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [OneDrive, SharePoint, Microsoft 365]
tags: [delen, gedeeld, terugvinden, startpagina, onedrive]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden vaak dat een collega "iets heeft gedeeld" maar dat ze het niet meer terugvinden. Met dit artikel wijs je ze de plekken waar gedeelde bestanden staan, zonder dat je het bestand zelf hoeft op te sporen.

## Waar staat een gedeeld bestand

Een gedeeld bestand staat niet in de eigen OneDrive van de ontvanger. Het blijft bij de eigenaar of in de SharePoint-site staan. De ontvanger krijgt alleen toegang en een verwijzing.

| Plek | Wat je er ziet |
| --- | --- |
| Mail van de afzender | De uitnodiging met een koppeling naar het bestand |
| OneDrive op het web, onderdeel Gedeeld | Bestanden en mappen die met jou zijn gedeeld |
| Microsoft 365-startpagina | Recent geopende en gedeelde bestanden, te filteren op type |
| Office-app, Bestand en dan Openen | Lijst met recente en gedeelde bestanden |
| Teams, tabblad Bestanden | Bestanden uit kanalen en chats |

De naam van het menu kan per versie iets afwijken, bijvoorbeeld Gedeeld of Gedeeld met mij.

## Stappen voor de gebruiker

1. Open OneDrive in de browser en kies Gedeeld in het linkermenu.
2. Gebruik de tabbladen of filters om op persoon of op datum te zoeken.
3. Open de Microsoft 365-startpagina en zoek op de bestandsnaam of de naam van de afzender.
4. Vind je niets, zoek dan in de mailbox naar de uitnodiging van de afzender.

## Als het bestand niet verschijnt

- Vraag de afzender of het bestand met het juiste account is gedeeld. Een privéadres of een tweede werkaccount komt vaak voor.
- Controleer of de afzender een koppeling zonder aanvullende rechten heeft gestuurd. Dan staat het bestand niet altijd in de lijst en moet de gebruiker de koppeling uit de mail openen.
- Vraag aan de afzender of de toegang is ingetrokken of is verlopen.

## Tip voor de servicedesk

Laat de gebruiker het bestand na het openen een snelkoppeling geven via Toevoegen aan Mijn bestanden, zodat het blijvend te vinden is.

## Controle achteraf

- De gebruiker heeft het bestand geopend vanuit een van de genoemde plekken.
- De gebruiker weet waar hij gedeelde bestanden de volgende keer zoekt.
- In het ticket staat met welk account het bestand is gedeeld.
---
id: sd-sharepoint-zoeken-vindt-bestand-niet
title: SharePoint-zoekfunctie vindt een bestand niet: indexering en rechten
category: servicedesk
subcategory: OneDrive en SharePoint
description: Verklaart waarom nieuwe of afgeschermde bestanden niet in de SharePoint-zoekresultaten verschijnen.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [SharePoint, Microsoft Search]
tags: [sharepoint, zoeken, indexering, rechten, zoekresultaten]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker zoekt in SharePoint naar een bestand dat zeker bestaat, maar het komt niet terug. In dit artikel stel je vast of het om vertraging, rechten of een instelling gaat.

## Hoe zoeken werkt

SharePoint doorzoekt niet de bestanden zelf, maar een index. Een nieuw bestand komt pas na enige tijd in de index. Daarnaast toont de zoekfunctie alleen resultaten waar de gebruiker toegang toe heeft. Een bestand zonder leesrechten verschijnt dus nooit, ook niet als de titel exact klopt.

## Oorzaken en aanpak

| Oorzaak | Herkennen | Oplossing |
| --- | --- | --- |
| Bestand is net geüpload | Open je het via de bibliotheek, dan werkt het wel | Wacht een tijd en zoek opnieuw |
| Gebruiker heeft geen rechten | Directe koppeling geeft een melding dat toegang vereist is | Toegang laten verlenen door de sitebeheerder |
| Zoekbereik te smal | Zoekt alleen binnen de huidige map of site | Kies het bredere zoekbereik, bijvoorbeeld alle sites |
| Bibliotheek is uitgesloten van zoeken | Geen enkel bestand uit de bibliotheek komt terug | Bibliotheekinstellingen controleren |
| Bestandsnaam of tekst wijkt af | Zoekterm komt niet voor in titel of inhoud | Zoek op een ander kenmerk, zoals de eigenaar |

## Stappen voor de beheerder

1. Open het bestand direct in de bibliotheek en controleer of het zichtbaar is voor de gebruiker.
2. Ga naar de bibliotheekinstellingen en open de geavanceerde instellingen.
3. Controleer de optie die bepaalt of items uit deze bibliotheek in zoekresultaten mogen verschijnen.
4. Heeft de gebruiker geen rechten, regel dat dan via de eigenaar van de site, niet via een omweg.

## Let op

Verleen nooit extra rechten alleen om een zoekprobleem te verhelpen. Controleer eerst of de gebruiker het bestand mag zien.

## Controle achteraf

- Het bestand verschijnt voor de gebruiker in de zoekresultaten, of de gebruiker weet waarom niet.
- Eventuele rechten zijn verleend door de eigenaar van de site.
- In het ticket staat de oorzaak: vertraging, rechten of bibliotheekinstelling.
---
id: sd-waar-bewaar-ik-bestanden-uitleg
title: Waar bewaar je wat: OneDrive, Teams/SharePoint of netwerkschijf uitleggen
category: servicedesk
subcategory: OneDrive en SharePoint
description: Geeft eenvoudige vuistregels over persoonlijke en gedeelde opslaglocaties voor gebruikers.
kind: concept
platform: Microsoft 365
difficulty: beginner
tech: [OneDrive, SharePoint, Teams]
tags: [opslag, onedrive, teams, sharepoint, netwerkschijf]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel gebruikers weten niet waar ze een bestand moeten opslaan. Het gevolg is verspreiding van versies en verloren werk. Gebruik deze uitleg om de vragen kort en consequent te beantwoorden.

## Overzicht

| Locatie | Is bedoeld voor | Wie kan erbij |
| --- | --- | --- |
| OneDrive | Persoonlijke werkbestanden, concepten | Alleen jij, tenzij je deelt |
| Teams of SharePoint | Bestanden van een team, project of afdeling | Alle leden van het team of de site |
| Netwerkschijf | Oudere gedeelde mappen, soms nog voor gespecialiseerde software | Volgens de rechten op de bestandsserver |
| Lokale schijf (C:) | Alleen tijdelijk of programma's | Alleen die computer, geen back-up |

## Vuistregels

1. Is het bestand van jou alleen, kies dan OneDrive.
2. Moeten meerdere collega's eraan werken of het bewaren als het team verandert, kies dan Teams of SharePoint.
3. Staat het in de netwerkschijf, werk dan daar, tenzij de organisatie een migratie heeft aangekondigd.
4. Sla werk nooit uitsluitend op de lokale schijf op of op een USB-stick.

## Veelgestelde vragen

- Wat gebeurt er als ik uit dienst ga? Persoonlijke OneDrive-bestanden worden volgens het beleid van de organisatie bewaard of verwijderd. Bestanden in een team blijven bij het team.
- Kan ik een bestand verplaatsen? Ja, via kopiëren of verplaatsen in de browser, of door te slepen in Verkenner. Let op de rechten op de nieuwe plek.
- Is een bestand in OneDrive automatisch gedeeld? Nee, alleen als je het deelt.

## Tip

Laat gebruikers bij twijfel de vraag stellen: wie moet dit over een jaar nog kunnen openen? Dat bepaalt de plek.

## Controle achteraf

- De gebruiker kan zelf uitleggen waar het bestand hoort.
- Het bestand staat op de afgesproken locatie en niet meer lokaal.
- Eventuele afwijkingen zijn vastgelegd in het ticket.
---
id: sd-organisatiesjablonen-word-powerpoint
title: Organisatiesjablonen voor Word en PowerPoint vinden en gebruiken
category: servicedesk
subcategory: Office
description: Legt uit waar huisstijlsjablonen staan en wat je doet als ze niet verschijnen.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Word, PowerPoint, Microsoft 365]
tags: [sjablonen, huisstijl, word, powerpoint, organisatie]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties leveren vaak sjablonen met logo, lettertype en kleuren. Gebruikers moeten die kunnen kiezen bij het maken van een nieuw document. Dit artikel laat zien waar je ze vindt en wat je controleert als ze ontbreken.

## Sjabloon kiezen

1. Open Word of PowerPoint.
2. Kies Bestand en dan Nieuw.
3. Zoek een tabblad met de naam van de organisatie, of het tabblad Gedeeld of Persoonlijk.
4. Kies het sjabloon. Er opent een nieuw document zonder dat het sjabloon zelf wijzigt.

## Soorten sjablonen

| Soort | Waar het staat | Wie beheert het |
| --- | --- | --- |
| Organisatiesjabloon | Centrale plek voor de hele organisatie | De beheerder van Microsoft 365 |
| Persoonlijk sjabloon | Map met aangepaste Office-sjablonen in Documenten | De gebruiker zelf |
| Teamsjabloon | Bibliotheek van een team of site | De eigenaar van het team |

## Sjablonen verschijnen niet

- Controleer of de gebruiker is aangemeld in Office met het werkaccount. Zonder werkaccount ontbreekt het tabblad van de organisatie.
- Sluit Office volledig af en open het opnieuw. Een nieuw gepubliceerd sjabloon verschijnt niet altijd direct.
- Controleer in de opties van Word of PowerPoint, bij Opslaan, de standaardlocatie voor persoonlijke sjablonen.
- Vraag de beheerder of het sjabloon is gepubliceerd en of de gebruiker toegang heeft.

## Wat je niet doet

Open een sjabloon niet om er direct in te werken en op te slaan als origineel. Gebruik Nieuw, zodat er een kopie ontstaat. Wijzig een sjabloon alleen als dat de bedoeling is, en dan na overleg met de beheerder.

## Controle achteraf

- De gebruiker ziet het organisatietabblad en kan een nieuw document starten.
- Het nieuwe document heeft de juiste huisstijl.
- Is een sjabloon niet gepubliceerd, dan is dat doorgegeven aan de beheerder.
---
id: sd-powerpoint-bestand-te-groot-comprimeren
title: PowerPoint-bestand te groot: afbeeldingen en media comprimeren
category: servicedesk
subcategory: Office
description: Beschrijft de ingebouwde opties om een presentatie kleiner te maken voor delen en mailen.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [PowerPoint, Microsoft 365]
tags: [powerpoint, comprimeren, bestandsgrootte, afbeeldingen, video]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een presentatie met veel foto's of video kan te groot zijn voor e-mail of voor delen. Met de ingebouwde functies maak je het bestand kleiner zonder extra programma.

## Waar zit de grootte

Bekijk eerst het bestand: foto's, ingesloten video en ongebruikte dia-indelingen zijn de gewone oorzaak. Controleer dat voordat je gaat comprimeren.

## Afbeeldingen comprimeren

1. Maak een kopie van de presentatie. Compressie is niet altijd terug te draaien.
2. Selecteer een afbeelding en open het tabblad Afbeeldingsindeling.
3. Kies Afbeeldingen comprimeren.
4. Zet de optie Alleen op deze afbeelding toepassen uit, zodat alle afbeeldingen meegaan.
5. Laat de optie voor het verwijderen van bijgesneden gebieden aan staan.
6. Kies een resolutie. Een lagere resolutie geeft een kleiner bestand. Voor weergave op een scherm is een lage tot gemiddelde resolutie meestal voldoende.

## Media comprimeren

1. Kies Bestand en dan Informatie.
2. Kies Media comprimeren, als de presentatie video of audio bevat.
3. Kies een kwaliteit: hogere kwaliteit blijft scherper, lagere kwaliteit maakt het bestand kleiner.

## Andere maatregelen

| Maatregel | Effect |
| --- | --- |
| Video koppelen in plaats van insluiten | Presentatie wordt veel kleiner, maar de video moet beschikbaar blijven |
| Ongebruikte dia's verwijderen | Kleiner bestand |
| Delen via OneDrive of SharePoint | Een koppeling in plaats van een bijlage |

## Let op

Na het comprimeren de presentatie doorlopen en controleren of de afbeeldingen nog scherp genoeg zijn. Bewaar het origineel tot dat is gebeurd.

## Controle achteraf

- Het bestand is kleiner, bekijk de grootte in Verkenner.
- Afbeeldingen en video zijn nog goed leesbaar.
- De gebruiker kan de presentatie mailen of delen.
---
id: sd-office-document-wachtwoord-vergeten
title: Wachtwoord van een beveiligd Office-document vergeten: wat wel en niet kan
category: servicedesk
subcategory: Office
description: Legt documentversleuteling uit en waarom de servicedesk het wachtwoord niet kan terughalen.
kind: concept
platform: Microsoft 365
difficulty: gemiddeld
tech: [Word, Excel, PowerPoint]
tags: [wachtwoord, versleuteling, office, document, herstel]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker is het wachtwoord van een Word-, Excel- of PowerPoint-bestand vergeten en vraagt de servicedesk om het te herstellen. Dit artikel legt uit waarom dat niet kan en welke alternatieven er wel zijn.

## Waarom herstel niet kan

Met de functie Met wachtwoord versleutelen wordt de inhoud van het bestand versleuteld. Het wachtwoord is de sleutel. Microsoft slaat het niet op en de servicedesk kan het ook niet opvragen. Zonder wachtwoord blijft de inhoud onleesbaar.

## Twee soorten beveiliging

| Soort | Wat het doet | Herstelbaar door de servicedesk |
| --- | --- | --- |
| Wachtwoord om te openen | Versleutelt het bestand | Nee |
| Beperken van bewerken of werkmapstructuur | Voorkomt wijzigen, maar het bestand is leesbaar | Meestal niet via de servicedesk, vraag de maker |

## Wat de servicedesk wel kan doen

1. Vraag de gebruiker te zoeken in een wachtwoordkluis, een eerder bericht of een notitie waar het wachtwoord zou kunnen staan.
2. Controleer of er een onversleutelde versie bestaat: eerdere versies in OneDrive of SharePoint, een e-mailbijlage, een back-up of een kopie van een collega.
3. Controleer bij een gedeeld bestand of de eigenaar het wachtwoord kent.
4. Vraag de gebruiker de inhoud opnieuw op te bouwen als er geen kopie is.

## Wat je niet doet

- Installeer geen programma's van internet om wachtwoorden te kraken. Die zijn onbetrouwbaar en kunnen schadelijke software bevatten.
- Stuur het bestand niet naar onbekende websites.
- Beloof de gebruiker geen herstel.

## Preventie

Adviseer gebruikers het wachtwoord op te slaan in de wachtwoordmanager van de organisatie. Voor het beveiligen van gedeelde bestanden is toegangsbeheer in OneDrive of SharePoint meestal beter dan een bestandswachtwoord.

## Controle achteraf

- De gebruiker weet dat het wachtwoord niet kan worden hersteld.
- Er is gezocht naar een onversleutelde kopie of eerdere versie.
- In het ticket staat het resultaat en het preventieadvies.
---
id: sd-excel-sheetweergaven-gedeeld-filteren
title: Filteren in een gedeeld Excel-bestand zonder anderen te storen met Sheetweergaven
category: servicedesk
subcategory: Office
description: Legt uit hoe Sheetweergaven werken bij gelijktijdig bewerken in OneDrive of SharePoint.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Excel, OneDrive, SharePoint]
tags: [excel, sheetweergave, filteren, samenwerken, gedeeld]
wp: [B1-K1-W2]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als meerdere mensen tegelijk in een Excel-bestand werken en een van hen filtert of sorteert, ziet iedereen de wijziging. Met Sheetweergaven past een gebruiker de weergave alleen voor zichzelf aan.

## Wanneer werkt het

| Voorwaarde | Toelichting |
| --- | --- |
| Bestand staat in OneDrive of SharePoint | Op een lokale schijf of netwerkschijf werkt samen bewerken niet op deze manier |
| Gebruiker bewerkt in een versie van Excel met Sheetweergaven | Beschikbaar in Excel voor Microsoft 365 en Excel voor het web |
| Het bestand is een xlsx-bestand | Oudere formaten ondersteunen dit niet |

## Een weergave maken

1. Open het gedeelde bestand en kies het tabblad Weergave.
2. Kies Sheetweergaven en dan Nieuw.
3. Geef de weergave een herkenbare naam, bijvoorbeeld de eigen naam of het doel.
4. Pas filters of sortering toe. Alleen deze weergave verandert, collega's zien hun eigen overzicht.
5. Sluit de weergave als je klaar bent met Afsluiten.

## Wat gebruikers moeten weten

- Een benoemde weergave wordt in het bestand bewaard en is zichtbaar voor anderen. Verwijder eigen weergaven die niet meer nodig zijn.
- Bewerken van gegevens blijft gewoon voor iedereen zichtbaar. Alleen de weergave van filters en sortering is persoonlijk.
- Zit de gebruiker nog in de standaardweergave, dan gelden filters voor iedereen. Controleer de naam van de actieve weergave.

## Problemen

| Probleem | Controle |
| --- | --- |
| Optie is grijs | Controleer of het bestand in OneDrive of SharePoint staat en niet is uitgecheckt |
| Collega ziet het filter toch | De gebruiker werkt nog in de standaardweergave |
| Weergave verdwenen | Een andere gebruiker kan hem hebben verwijderd |

## Controle achteraf

- De gebruiker werkt in een eigen weergave met naam.
- Collega's zien hun eigen filter niet gewijzigd.
- Niet meer gebruikte weergaven zijn opgeruimd.
---
id: sd-word-naar-pdf-opmaak-behouden
title: Word-document als PDF opslaan met behoud van opmaak, koppelingen en bladwijzers
category: servicedesk
subcategory: Office
description: Beschrijft de juiste exportopties zodat de PDF er net zo uitziet en werkt als het origineel.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Word, PDF]
tags: [word, pdf, export, bladwijzers, koppelingen]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een PDF die vanuit Word wordt gemaakt, moet er hetzelfde uitzien, de koppelingen moeten werken en de bladwijzers moeten het navigeren makkelijker maken. Dit hangt af van de gekozen opties.

## Stappen

1. Kies in Word Bestand en dan Opslaan als, en kies bij het type PDF. Of kies Exporteren en dan PDF/XPS-document maken.
2. Kies onderaan de optimalisatie. Standaard is geschikt voor online lezen en afdrukken, Minimale grootte maakt het bestand kleiner maar met lagere kwaliteit.
3. Open Opties.
4. Zet Bladwijzers maken met aan en kies Koppen, zodat de kopstructuur als inhoud in de PDF komt.
5. Laat de optie voor documentstructuurtags voor toegankelijkheid aan staan.
6. Bevestig met OK en sla op.

## Wat gebeurt er met wat

| Onderdeel | Resultaat in de PDF |
| --- | --- |
| Koppelingen naar websites | Blijven klikbaar |
| Inhoudsopgave met paginanummers | Wordt klikbaar als de opgave in Word is gemaakt met koppen |
| Lettertypen | Worden ingesloten, ook als de lezer ze niet heeft |
| Opmerkingen en revisies | Verschijnen mogelijk in de PDF, controleer dit eerst |

## Vooraf controleren

- Accepteer of verwijder wijzigingen in revisiemodus.
- Verberg of verwijder opmerkingen als die niet bedoeld zijn voor de lezer.
- Controleer de documenteigenschappen op persoonlijke gegevens, bijvoorbeeld de auteursnaam.

## Problemen

Ziet de PDF er anders uit dan het origineel, controleer dan of alle lettertypen beschikbaar zijn en of het document niet in compatibiliteitsmodus staat. Werken de bladwijzers niet, dan zijn de koppen waarschijnlijk met de hand opgemaakt in plaats van met stijlen als Kop 1.

## Controle achteraf

- Open de PDF en controleer of de bladwijzers in het zijpaneel staan.
- Klik een paar koppelingen en inhoudsopgaveregels aan.
- Vergelijk de opmaak met het Word-document.
---
id: sd-office-toegankelijkheidscontrole
title: Toegankelijkheidscontrole in Word, PowerPoint en Outlook gebruiken
category: servicedesk
subcategory: Office
description: Laat zien hoe gebruikers documenten controleren op alternatieve tekst, kopstructuur en leesvolgorde.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [Word, PowerPoint, Outlook]
tags: [toegankelijkheid, alt-tekst, kopstructuur, leesvolgorde, office]
wp: [B1-K1-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Documenten en e-mails moeten ook leesbaar zijn voor mensen die een schermlezer gebruiken of slecht zien. Office heeft een ingebouwde controle die veelvoorkomende problemen aanwijst.

## De controle starten

1. Open het document, de presentatie of het bericht.
2. Kies het tabblad Controleren.
3. Kies Toegankelijkheid controleren.
4. Er opent een deelvenster met de resultaten, gesorteerd op ernst: fouten, waarschuwingen en tips.
5. Kies een melding om uitleg te zien en het onderdeel te herstellen.

## Veelvoorkomende meldingen

| Melding | Wat je doet |
| --- | --- |
| Alternatieve tekst ontbreekt | Klik met rechts op de afbeelding en kies Alternatieve tekst bewerken. Beschrijf kort wat de afbeelding laat zien. Is het alleen decoratie, markeer het dan als decoratief |
| Geen echte kopstructuur | Gebruik de stijlen Kop 1, Kop 2 en niet alleen vet of groter lettertype |
| Tabel zonder koprij | Markeer de eerste rij als koprij in de tabeleigenschappen |
| Onduidelijke koppelingstekst | Vervang tekst als hier klikken door een beschrijving, bijvoorbeeld de naam van de pagina |
| Slecht contrast | Kies een donkere tekstkleur op een lichte achtergrond |
| Leesvolgorde in een dia | Pas de volgorde van de objecten aan, zodat een schermlezer ze in de juiste volgorde voorleest |

## Per programma

- Word: let vooral op koppen, afbeeldingen en tabellen.
- PowerPoint: let op titels per dia en leesvolgorde. Elke dia heeft een unieke titel nodig.
- Outlook: de controle werkt in een nieuw bericht. Let op koppelingstekst en afbeeldingen.

## Aandachtspunt

De controle vindt niet alles. Een afbeelding mét alt-tekst kan nog steeds een slechte beschrijving hebben. Lees dus zelf na.

## Controle achteraf

- Het deelvenster toont geen fouten meer.
- Afbeeldingen hebben een zinvolle beschrijving of zijn als decoratief gemarkeerd.
- Het document is met de schermlezer of de functie Voorlezen kort doorgelopen.
---
id: sd-office-snel-online-herstel
title: Microsoft 365 Apps herstellen met Snelle reparatie en Online reparatie
category: servicedesk
subcategory: Office
description: Beschrijft wanneer je welke reparatie kiest en wat de gebruiker ervan merkt.
kind: troubleshooting
platform: Windows
difficulty: gemiddeld
tech: [Microsoft 365 Apps, Windows 11]
tags: [office, reparatie, snelle-reparatie, online-reparatie, crash]
wp: [B1-K2-W1]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als Word, Excel of Outlook blijft crashen, niet opent of vreemde meldingen geeft, helpt een reparatie van de installatie vaak. Windows biedt twee niveaus.

## Het verschil

| Eigenschap | Snelle reparatie | Online reparatie |
| --- | --- | --- |
| Internet nodig | Nee | Ja |
| Duur | Kort | Langer, de installatie wordt opnieuw uitgevoerd |
| Geschikt voor | Kleine fouten, beschadigde bestanden | Hardnekkige problemen als de snelle reparatie niet helpt |
| Merkt de gebruiker | Apps zijn tijdelijk niet beschikbaar | Idem, langer en met veel dataverkeer |

## Stappen

1. Laat de gebruiker alle Office-bestanden opslaan en sluit alle Office-programma's, ook Outlook.
2. Open Instellingen en dan Apps, en kies Geïnstalleerde apps.
3. Zoek Microsoft 365 of Microsoft Office in de lijst, open het menu en kies Geavanceerde opties of Wijzigen.
4. Kies Snelle reparatie en start de reparatie.
5. Werkt het probleem daarna nog, herhaal dan met Online reparatie.
6. Start de computer opnieuw op als daarom wordt gevraagd.

## Wat blijft behouden

Bestanden, sjablonen en gebruikersinstellingen blijven meestal staan. Een Outlook-profiel blijft ook bestaan. Wil je zeker zijn, maak dan een back-up van belangrijke instellingen of exporteer eerst wat nodig is.

## Als het niet lukt

- Heeft de gebruiker geen rechten om apps te wijzigen, dan moet de beheerder dit uitvoeren of via software-uitrol opnieuw laten installeren.
- Blijft het probleem na online herstel, test dan in een nieuw Windows-profiel om te zien of het aan het profiel ligt.
- Controleer of Office bij is gewerkt via een update.

## Controle achteraf

- De problematische app start zonder foutmelding.
- Het probleem is niet terug na een herstart.
- In het ticket staat welke reparatie is uitgevoerd en of die hielp.
