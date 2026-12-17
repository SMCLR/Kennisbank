---
id: sd-afdrukken-vanaf-telefoon-tablet
title: Afdrukken vanaf een telefoon of tablet ondersteunen
category: servicedesk
subcategory: Printen en scannen
description: Mogelijkheden en beperkingen van mobiel printen in een zakelijke omgeving.
kind: troubleshooting
platform: iOS, Android, printers
difficulty: gemiddeld
tech: [AirPrint, Mopria, IPP]
tags: [printen, mobiel, airprint, mopria, tablet]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers willen steeds vaker direct vanaf hun telefoon of tablet afdrukken. Dit artikel laat zien welke methoden er zijn, waarom het in een zakelijk netwerk vaak mislukt en hoe je de oorzaak vindt.

## Methoden

| Methode | Toestel | Vereiste |
| --- | --- | --- |
| AirPrint | iPhone, iPad | Printer ondersteunt AirPrint, toestel en printer zitten in hetzelfde netwerksegment |
| Mopria of ingebouwde afdrukservice | Android | Printer ondersteunt Mopria of IPP, zelfde netwerk |
| App van de printerfabrikant | iOS en Android | App geïnstalleerd en printer gekoppeld |
| E-mail naar de printer | Beide | Printer of printserver heeft een mailadres en de functie staat aan |
| Cloudprintoplossing of pull-printing | Beide | Door de organisatie ingericht, gebruiker logt in met bedrijfsaccount |

## Stappen bij een melding

1. Vraag op welk wifi-netwerk het toestel zit. Een gastnetwerk of een apart wifi-netwerk voor mobiele apparaten ziet de printer vaak niet.
2. Controleer of de printer in een ander VLAN staat. AirPrint vindt printers via Bonjour (mDNS), en dat verkeer wordt standaard niet tussen netwerksegmenten doorgegeven.
3. Laat een werkende collega met dezelfde printer testen. Lukt het hem wel, dan ligt het aan het toestel of het netwerk van de gebruiker.
4. Controleer of AirPrint of IPP op de printer aanstaat in de webinterface van de printer.
5. Bij een zakelijke werkprofiel-telefoon: kijk of beleid het afdrukken uit werkapps blokkeert.

Test vanaf de pc of de printer bereikbaar is:

```powershell
Test-NetConnection -ComputerName printer01.example.local -Port 631
```

Poort 631 is de standaardpoort voor IPP.

## Beperkingen om uit te leggen

- Zonder mDNS-doorgifte tussen netwerken blijft de printer onzichtbaar. Dat is een ontwerpkeuze, geen storing.
- Printers met een gebruikerspincode of badge werken alleen met pull-printing.
- Opmaak kan afwijken van de pc-versie.

## Controle achteraf

- Een testpagina vanaf het toestel komt uit de juiste printer.
- De gebruiker weet welk wifi-netwerk of welke app hij moet gebruiken.
- Is een netwerkaanpassing nodig, dan is die als wijziging vastgelegd en niet als losse uitzondering.
---
id: sd-apple-id-zakelijke-iphone
title: Persoonlijke Apple ID op een zakelijke iPhone: wat mag en wat beheert de organisatie
category: servicedesk
subcategory: Mobiele apparaten
description: Uitleg over privacy, iCloud en wat MDM wel en niet kan zien.
kind: concept
platform: iOS
difficulty: gemiddeld
tech: [Apple, MDM, iCloud]
tags: [apple-id, iphone, mdm, privacy, icloud]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers vragen vaak of zij hun eigen Apple ID mogen gebruiken op een zakelijke iPhone en wat de werkgever dan kan zien. Met dit artikel geef je een eerlijk en consistent antwoord.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Persoonlijke Apple ID | Account van de gebruiker zelf, met eigen iCloud, foto's en aankopen |
| Beheerd Apple-account | Account dat de organisatie via Apple Business Manager of Apple School Manager aanmaakt |
| Supervised toestel | Zakelijk toestel via automatische inschrijving, met uitgebreide beheermogelijkheden |
| Gebruikersinschrijving | Lichte inschrijving voor privétoestellen, met scheiding tussen werk en privé |

## Wat de organisatie kan beheren

- Toestelgegevens zoals model, serienummer, iOS-versie en opslagruimte.
- Welke zakelijke apps zijn geïnstalleerd en of de toestelinstellingen aan het beleid voldoen.
- Een toegangscode afdwingen, het toestel vergrendelen of op afstand wissen.
- Op een supervised toestel: ook beperkingen, bijvoorbeeld op iCloud-back-up van zakelijke gegevens.

## Wat MDM niet hoort te zien

Persoonlijke berichten, privéfoto's, privémail, browsergeschiedenis en persoonlijke app-inhoud worden niet door MDM uitgelezen. Bij gebruikersinschrijving blijven privégegevens gescheiden van werkgegevens.

## Antwoord aan de gebruiker

1. Een persoonlijke Apple ID aanmelden mag meestal, tenzij het beleid dit verbiedt. Controleer het beleid van jouw organisatie.
2. Zakelijke gegevens horen in beheerde apps, niet in persoonlijke iCloud.
3. Bij uitdienst: de gebruiker meldt zijn persoonlijke Apple ID af en zet Zoek mijn iPhone uit voordat het toestel terugkomt.
4. Een toestel dat nog aan een persoonlijke Apple ID vastzit, kan niet zomaar opnieuw worden ingericht (activeringsslot).

## Controle achteraf

- De gebruiker weet wat de organisatie wel en niet kan zien.
- Zakelijke gegevens staan niet in persoonlijke iCloud.
- Het toestel is correct ingeschreven en meldt zich als compliant.
---
id: sd-nieuwe-zakelijke-smartphone-overzetten
title: Gegevens en apps overzetten naar een nieuwe zakelijke smartphone
category: servicedesk
subcategory: Mobiele apparaten
description: Volgorde van stappen zodat zakelijke apps, contacten en inschrijving goed meekomen.
kind: procedure
platform: iOS, Android
difficulty: gemiddeld
tech: [MDM, Authenticator]
tags: [smartphone, overzetten, mdm, mfa, migratie]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een nieuwe zakelijke smartphone gaat het vaak mis op de volgorde: de oude telefoon wordt gewist voordat de MFA-app is overgezet, of de nieuwe is nog niet ingeschreven in MDM. Met deze volgorde voorkom je dat.

## Voorbereiding

1. Controleer in het ticket of het nieuwe toestel al bij de organisatie is geregistreerd (serienummer in MDM of Apple Business Manager).
2. Vraag de gebruiker de oude telefoon pas in te leveren als alles is overgezet.
3. Controleer of de MFA-app is overgezet. Zie het artikel over Authenticator overzetten voor de details.

## Volgorde

| Stap | Actie |
| --- | --- |
| 1 | Nieuwe telefoon inschakelen en verbinden met wifi |
| 2 | Inschrijving in MDM laten doorlopen. Zakelijke apps en beleid worden daarna automatisch geïnstalleerd |
| 3 | Persoonlijke gegevens overzetten met de eigen functie van het besturingssysteem, bijvoorbeeld Quick Start op iPhone of het overzetten van Google-gegevens bij Android |
| 4 | MFA-app, wachtwoordmanager en eventuele zakelijke e-mail inrichten |
| 5 | Zakelijke SIM of eSIM activeren en het nummer controleren |
| 6 | Testen: bellen, mail, agenda, VPN en de belangrijkste zakelijke app |
| 7 | Oude telefoon uit MDM halen of laten wissen, pas na akkoord van de gebruiker |

## Let op

- Zakelijke app-gegevens komen niet altijd mee in de privéback-up. Sommige beheerde apps zijn bewust van back-up uitgesloten.
- Het wissen van de oude telefoon is niet terug te draaien. Noteer in het ticket dat de gebruiker akkoord heeft gegeven.
- Controleer of de oude telefoon niet nog in de MDM-lijst staat, anders telt hij mee als extra licentie.

## Controle achteraf

- De nieuwe telefoon staat in MDM en meldt zich als compliant.
- De gebruiker kan inloggen met MFA zonder de oude telefoon.
- De oude telefoon is gewist en uit MDM verwijderd.
---
id: sd-beheerde-play-store-app-ontbreekt
title: App ontbreekt in de beheerde Google Play Store van het werkprofiel
category: servicedesk
subcategory: Mobiele apparaten
description: Waarom alleen goedgekeurde apps zichtbaar zijn en hoe je een app aanvraagt.
kind: troubleshooting
platform: Android
difficulty: gemiddeld
tech: [Android Enterprise, Managed Google Play, MDM]
tags: [android, werkprofiel, play-store, mdm, app]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Android Enterprise | https://www.android.com/enterprise/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker met een Android-werkprofiel zoekt een app in de werk-Play Store en vindt hem niet. Dat is meestal geen fout maar beleid. Dit artikel helpt je de oorzaak te vinden.

## Hoe het werkt

Bij een werkprofiel heeft de gebruiker twee app-winkels: de privé Play Store en de beheerde Google Play voor werk. In de beheerde winkel verschijnen alleen apps die de beheerder heeft goedgekeurd of toegewezen in de MDM-console.

## Oorzaken

| Oorzaak | Controle |
| --- | --- |
| App is niet goedgekeurd | Zoek de app in de MDM-console onder de goedgekeurde apps |
| App is wel goedgekeurd maar niet toegewezen aan deze gebruiker of groep | Controleer de groepslidmaatschappen van de gebruiker |
| Toestel voldoet niet aan de eisen van de app | Controleer Android-versie en toestelmodel in de app-gegevens |
| App is niet beschikbaar in het land of de regio | Controleer de beschikbaarheid in de Play-vermelding |
| Wijziging is nog niet gesynchroniseerd | Laat de gebruiker de werk-Play Store sluiten en opnieuw openen, of wacht enkele minuten |
| De gebruiker kijkt in de privé Play Store | Laat hem de app met het koffertje of de werktab gebruiken |

## Stappen

1. Controleer dat het toestel een werkprofiel heeft en bij de gebruiker is ingeschreven.
2. Vraag de naam van de app en waarvoor hij nodig is.
3. Bestaat de app al als goedgekeurd? Wijs hem dan toe aan de juiste groep.
4. Bestaat hij niet? Zet een aanvraag door naar de afdeling die apps beoordeelt. Vermeld naam, uitgever, doel en aantal gebruikers.
5. Laat de gebruiker de app niet zelf installeren in het privéprofiel om werkgegevens daarin te gebruiken.

## Controle achteraf

- De app staat in de beheerde Play Store en is geïnstalleerd in het werkprofiel.
- De goedkeuring is vastgelegd in het ticket.
- De gebruiker weet waar hij toekomstige aanvragen kan indienen.
---
id: sd-mail-veel-ontvangers-bcc-datalek
title: Mail aan veel externe ontvangers: BCC gebruiken en datalekken voorkomen
category: servicedesk
subcategory: E-mail en Outlook
description: Gebruikers adviseren over BCC en alternatieven bij massamail naar externen.
kind: concept
platform: Outlook
difficulty: beginner
tech: [Outlook, Exchange]
tags: [bcc, e-mail, datalek, avg, massamail]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomend datalek is een mail aan veel externe ontvangers waarbij alle adressen zichtbaar in Aan of Cc staan. Dit artikel helpt je gebruikers te adviseren en een ontstane fout goed te behandelen.

## Wat is het risico

Het e-mailadres van een persoon is een persoonsgegeven. Staan 80 klanten zichtbaar in Aan of Cc, dan krijgen zij elkaars adres te zien. Dat kan een datalek zijn, zeker als de lijst iets verraadt, zoals klanten van een zorgverlener.

## Opties voor de verzender

| Optie | Geschikt voor | Let op |
| --- | --- | --- |
| Bcc | Kleine groepen, eenmalige mail | Adressen in Bcc zijn voor ontvangers niet zichtbaar, maar de verzender kan zich vergissen |
| Mailmerge (afdruk en e-mail samenvoegen) | Persoonlijke berichten aan een groter aantal | Controleer eerst op een testadres |
| Nieuwsbriefdienst | Regelmatige mailings | Afmelden en verwerkersovereenkomst moeten geregeld zijn |
| Deelmap of portaal | Documenten voor veel externen | Beperk toegang en verloop van de link |

## Bcc zichtbaar maken in Outlook

Open een nieuw bericht en zet het veld Bcc aan via het tabblad Opties van het bericht. Zet je eigen adres in Aan, en alle externen in Bcc.

## Als het toch misgaat

1. Laat de gebruiker direct melden bij de servicedesk, ook als hij twijfelt.
2. Probeer het bericht terug te halen als beide partijen intern zijn. Bij externe ontvangers werkt terughalen niet betrouwbaar.
3. Leg vast: tijdstip, aantal ontvangers, soort gegevens en onderwerp van de mail.
4. Schakel de functionaris gegevensbescherming of privacyfunctionaris in. Zij beoordelen of een melding bij de Autoriteit Persoonsgegevens nodig is. Een melding moet in de regel binnen 72 uur na ontdekking gebeuren.
5. Overweeg een vervolgmail aan de ontvangers, in overleg met de privacyfunctionaris.

## Preventie

- Vraag de beheerder naar een Exchange-regel die waarschuwt bij veel externe ontvangers.
- Geef een korte instructie over Bcc in de gebruikersinformatie.

## Controle achteraf

- De gebruiker weet wanneer Bcc wel en niet volstaat.
- Een gemelde fout is als incident vastgelegd en bij de privacyfunctionaris gemeld.
- Voor terugkerende mailings is een geschikt alternatief afgesproken.
