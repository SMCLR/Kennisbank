---
id: onedrive-sync-servicedesk
title: OneDrive-synchronisatieproblemen: diagnosepad
category: servicedesk
subcategory: Applicaties en Microsoft 365
description: Diagnoseer waarom OneDrive-bestanden niet synchroniseren met veilige controles van account, client, status, bestandsbeperkingen en opslag; leg bruikbare escalatiegegevens vast.
kind: troubleshooting
platform: OneDrive voor Windows en Microsoft 365
difficulty: beginner
tech: [OneDrive, Microsoft 365, Windows]
tags: [onedrive, synchronisatie, sync, bestanden, Microsoft 365, conflict, opslag, servicedesk]
wp: [B1-K1-W1, B1-K2-W2]
related: [logs-verzamelen-interpreteren, applicatie-logs-onderhoud-updates, geen-internet-diagnosepad]
status: general
errorcodes: []
source: Microsoft Support - Fix OneDrive sync problems | https://support.microsoft.com/en-us/office/fix-onedrive-sync-problems-0899b115-05f7-45ec-95b2-e4cc8c4670b2 | official | gecontroleerd 2026-12-01
---
## Doel

Dit diagnosepad helpt bij bestanden die niet verschijnen, blijven hangen, een fout tonen of op één apparaat niet actueel zijn. Begin met controles die geen gegevens wijzigen. Verwijder of verplaats geen bestanden om een synchronisatiefout op te lossen voordat duidelijk is of de lokale en cloudkopie compleet zijn.

## Wanneer gebruik je dit?

- Een bestand of map is niet zichtbaar op een ander apparaat of in OneDrive op het web.
- Het OneDrive-pictogram toont een fout, pauze of synchronisatie die niet verdergaat.
- Een gebruiker meldt conflictkopieën, ontbrekende wijzigingen of een volle opslagmelding.

## Diagnosepad

1. **Bepaal waar het probleem zit.** Vraag welk bestand of welke map ontbreekt, wanneer het voor het laatst goed werkte en of het probleem één bestand, één apparaat of meerdere gebruikers raakt.
2. **Controleer het account.** Vergelijk het account in de OneDrive-client met het account dat toegang heeft tot de bedoelde werk- of schoolmap. Controleer ook of de gebruiker de juiste OneDrive-tenant of gedeelde SharePoint-bibliotheek bekijkt. Vraag nooit om het wachtwoord of een verificatiecode.
3. **Controleer de verbinding en cloudkopie.** Laat de gebruiker de bedoelde locatie via OneDrive op het web openen. Als de nieuwste versie daar staat maar niet lokaal, richt het onderzoek zich op de client of het apparaat. Als de wijziging nergens zichtbaar is, controleer of de gebruiker het bestand echt heeft opgeslagen en of de juiste map of bibliotheek wordt bekeken.
4. **Lees de synchronisatiestatus.** Open het OneDrive-wolkje in het systeemvak en noteer de melding en eventuele fout. Controleer of synchronisatie actief is, gepauzeerd is of op een bestand wacht. Open bij een fout de detailmelding en noteer de betrokken bestandsnaam en reden.
5. **Controleer de client.** Bevestig dat de OneDrive-synchronisatieclient is gestart, is aangemeld met het juiste account en geen melding over een verouderde of niet-ondersteunde client toont. Noteer de clientversie voor de escalatie. Werk de client alleen bij via de organisatieprocedure of de officiële Microsoft-instructies.
6. **Controleer bestands- en padbeperkingen.** Kijk naar tekens in de naam die niet zijn toegestaan, een te lange volledige padnaam, een conflicterende naam of een itemtype dat de synchronisatie niet ondersteunt. Controleer de huidige Microsoft-limieten voor naam, pad, grootte en aantal items; deze kunnen per client en bestemming verschillen.
7. **Controleer opslag en toegang.** Controleer of OneDrive-opslag of lokale schijfruimte vol is. Controleer bij een gedeelde werkmap ook of de gebruiker nog toegang heeft en of de bibliotheek niet is verplaatst of verwijderd.
8. **Controleer conflict- of foutstatus.** Als OneDrive een conflictkopie maakt of een specifieke fout meldt, vergelijk de versies via de webweergave en laat de gebruiker bepalen welke inhoud behouden moet blijven. Verwijder geen conflictkopie voordat de gewenste inhoud is gecontroleerd.
9. **Pauzeren en hervatten alleen indien passend.** Als synchronisatie aantoonbaar gepauzeerd is, hervat deze via het OneDrive-menu en controleer of de status verandert. Pauzeren en hervatten is geen oplossing voor een toegangs-, opslag- of bestandsnaamfout.
10. **Reset of opnieuw instellen pas als laatste stap.** Een reset kan lokale synchronisatie-instellingen opnieuw opbouwen en tijd kosten. Gebruik alleen de op dat moment actuele officiële Microsoft-instructies voor de betreffende Windows-client. Controleer vooraf de cloudkopie, de lokale bestanden en de status van bestanden die nog niet zijn gesynchroniseerd. Voer geen resetcommando uit op basis van een oud artikel of zonder duidelijke reden.

## Veilig controleren

De eerste controles zijn interactief en lezen alleen statusinformatie:

- OneDrive-wolkje in het Windows-systeemvak: open de status en bekijk foutdetails.
- OneDrive op het web: controleer account, maplocatie en laatste wijziging.
- Verkenner: controleer of het bedoelde bestand lokaal bestaat en welke synchronisatie-indicator erbij staat.
- Windows-instellingen of Verkenner: controleer vrije lokale schijfruimte.
- OneDrive-webinstellingen of Microsoft 365-portaal: controleer beschikbare cloudopslag, als de gebruiker daar rechten voor heeft.

Vergelijk de bestandsnaam, map en gewijzigde datum. Gebruik geen privé- of persoonlijke OneDrive om een werkbestand tijdelijk te verplaatsen.

## Escaleren

Escalatie naar Microsoft 365- of endpointbeheer is passend als meerdere gebruikers tegelijk problemen hebben, de gebruiker geen toegang meer heeft, de synchronisatiestatus op een tenant- of beleidsfout wijst, of de veilige controles geen oorzaak tonen.

Leg bij de escalatie vast:

- datum en tijd met tijdzone waarop het probleem optrad;
- gebruiker, apparaat en Windows-versie volgens het organisatiebeleid;
- OneDrive-clientversie en of het een werk-/schoolaccount betreft;
- exacte fouttekst of status en de bestandsnaam of bibliotheek, zonder gevoelige inhoud;
- of de nieuwste versie in OneDrive op het web staat en of andere apparaten of gebruikers geraakt zijn;
- vrije lokale ruimte, beschikbare cloudopslag indien bekend, en de al uitgevoerde veilige controles;
- een screenshot van de statusmelding, ontdaan van persoonsgegevens of inhoud die niet nodig is.

Verzamel logbestanden alleen als beheer of support daarom vraagt en volg dan het bijbehorende privacy- en ticketbeleid. Gebruik bij escalatie het artikel **Logs verzamelen en interpreteren**.

## Niet doen

- Verwijder geen lokale map, conflictkopie of tijdelijke bestanden zolang niet vaststaat dat de gewenste inhoud veilig in de cloud staat.
- Ontkoppel het account niet, verwijder de client niet en reset de synchronisatie niet als eerste stap.
- Vraag niet om wachtwoorden, MFA-codes of toegang tot de inhoud van persoonlijke bestanden.
- Bij meerdere getroffen gebruikers: behandel het als een mogelijke tenant-, netwerk- of Microsoft 365-servicestoring en escaleer in plaats van ieder apparaat afzonderlijk te resetten.

> [!VERIFIEER] Bestandsnaam- en padlimieten, clientondersteuning en resetinstructies kunnen veranderen. Raadpleeg de actuele Microsoft Support-pagina en organisatie-instructies voordat je een bestand hernoemt, de client bijwerkt of synchronisatie reset.
