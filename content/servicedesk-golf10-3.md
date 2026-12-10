---
id: sd-teams-achtergrondeffecten-vervagen-ontbreekt
title: Achtergrond vervagen of eigen achtergrond instellen ontbreekt in Microsoft Teams
category: servicedesk
subcategory: Microsoft Teams
description: Los situaties op waarin gebruikers in Microsoft Teams hun achtergrond niet kunnen vervagen of geen eigen achtergrondafbeelding kunnen kiezen.
kind: troubleshooting
platform: Microsoft Teams / Windows 11
difficulty: beginner
tech: [Microsoft Teams, Windows 11, WebRTC]
tags: [Microsoft Teams, achtergrond vervagen, video-effecten, achtergrondeffecten, camera, VDI, AVX2, servicedesk, vergaderen]
wp: [B1-K1-W2, B1-K1-W3]
related: [microsoft-teams-audio-video-diagnosepad, sd-teams-cache-wissen-nieuwe-teams-windows, teams-client-startproblemen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers die thuiswerken of in een drukke kantoortuin zitten, willen tijdens een Teams-vergadering hun achtergrond vervagen of een bedrijfsachtergrond instellen. Als de knop `Effecten en avatars` of `Video-effecten` ontbreekt of grijs blijft, komt dat meestal door de gebruikte client (webbrowser in plaats van desktop-app), een VDI-sessie, een ontbrekende videodriver of een Teams-beleidsinstelling.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Optie `Achtergrondeffecten` ontbreekt volledig in de browser | Gebruiker neemt deel via Teams in een browser met beperkte ondersteuning (zoals oudere browser of niet-ondersteunde modus) | Laat de gebruiker overstappen naar de desktop-app van Microsoft Teams of naar een actuele versie van Edge/Chrome |
| Achtergrond vervagen werkt niet in Citrix of AVD (VDI) | Media-optimalisatie voor Teams in VDI is niet actief of niet geconfigureerd | Controleer via `Instellingen > Over Teams` of VDI-optimalisatie actief is en escaleer zo nodig naar werkplekbeheer |
| Knop voor achtergronden is wel zichtbaar, maar toepassen mislukt of camera valt uit | Verouderde grafische driver of corrupte lokale Teams-cache | Controleer de GPU-driver en leeg de cache van de nieuwe Teams-client |
| Eigen achtergrond uploaden (`Nieuwe toevoegen`) is niet beschikbaar | Organisatiebeleid (`Teams Meeting Policy`) beperkt achtergronden tot vervagen of vooraf goedgekeurde afbeeldingen | Controleer het geldende vergaderbeleid en informeer de gebruiker over bedrijfsrichtlijnen |
| Achtergrondeffecten ontbreken op een oudere laptop | Processor mist ondersteuning voor AVX2-instructies of apparaat voldoet niet aan minimale hardware-eisen | Controleer het laptopmodel en adviseer hardwarevervanging of een fysieke rustige achtergrond |

## Stappenplan

1. Vraag de gebruiker of de vergadering geopend is in de desktop-app van Microsoft Teams of in een webbrowser. Laat bij voorkeur de desktop-app starten.
2. Laat de gebruiker in het voorvertoningsscherm (vóór het klikken op `Nu deelnemen`) de camera inschakelen en klikken op `Effecten en avatars` > `Video-effecten`. Tijdens een lopende vergadering vindt de gebruiker dit via `Meer (...)` > `Video-effecten en instellingen`.
3. Controleer of de gebruiker werkt in een VDI-omgeving (zoals Citrix Workspace of Azure Virtual Desktop). In een niet-geoptimaliseerde VDI-sessie worden achtergrondeffecten bewust uitgeschakeld om CPU-overbelasting te voorkomen.
4. Controleer op een lokale Windows 11-werkplek de status van de camera en de grafische adapter met PowerShell.

```powershell safe
Get-CimInstance -ClassName Win32_VideoController | Select-Object Name, DriverVersion, Status
Get-PnpDevice -Class Camera | Select-Object FriendlyName, Status
```

5. Controleer of Microsoft Teams up-to-date is via de drie puntjes rechtsboven in Teams (`Instellingen en meer` > `Instellingen` > `Over Teams`). Installeer beschikbare updates en herstart Teams volledig.
6. Werkt het nog steeds niet terwijl het apparaat lokaal draait en de drivers actueel zijn? Leeg dan de cache van de nieuwe Teams-client (zie het artikel over cache wissen) en test opnieuw in een proefvergadering (`Nu vergaderen`).
7. Ontbreekt alleen de knop `Nieuwe toevoegen` voor eigen afbeeldingen? Controleer dan of de organisatie via Teams-beleid (`VideoFiltersMode`) alleen standaard- of bedrijfsachtergronden toestaat.

## Voorbeeld

```text output
Melding          : INC-2026-4108
Gebruiker        : M. Vermeulen (Klantenservice)
Klacht           : Kan achtergrond niet vervagen tijdens klantgesprek in Teams.

Diagnose:
- Gebruiker klikte op vergaderlink en nam deel via browser in plaats van desktop-app.
- Op werkplek is Microsoft Teams (nieuw) wel geinstalleerd.
- GPU-driver (Intel Iris Xe) en camera status: OK.

Actie:
- Vergadering opnieuw geopend in de Microsoft Teams desktop-app.
- In het deelnemerscherm 'Video-effecten' > 'Vervagen' getest.

Resultaat:
- Achtergrond vervagen en standaard bedrijfsachtergrond werken direct.
```

## Veelvoorkomende fouten

- Direct de hele Teams-client opnieuw installeren terwijl de gebruiker simpelweg in de webbrowser of in een ongeoptimaliseerde VDI-sessie zit.
- Vergeten dat de camera eerst ingeschakeld moet zijn voordat het effect op het voorbeeldscherm zichtbaar wordt.
- Denken dat een ontbrekende knop `Nieuwe toevoegen` een storing is, terwijl dit vaak bewust door het Teams-vergaderbeleid van de organisatie is uitgeschakeld.
- Niet controleren of een externe webcam of dock de camerastroom blokkeert.

## Controle achteraf

Start samen met de gebruiker een korte testvergadering via `Agenda` > `Nu vergaderen`, schakel de camera in en controleer of `Vervagen` en eventuele goedgekeurde bedrijfsachtergronden direct zichtbaar zijn zonder haperingen. Leg bij escalatie naar de 2e lijn vast: clientversie, lokaal of VDI, GPU-driverversie en of het probleem voor één gebruiker of een hele afdeling speelt.

---
id: sd-teams-vergadering-outlook-knop-ontbreekt
title: Knop 'Teams-vergadering' ontbreekt in Outlook-agenda: invoegtoepassing herstellen
category: servicedesk
subcategory: Microsoft Teams
description: Herstel de ontbrekende knop voor het plannen van een Microsoft Teams-vergadering in klassieke Outlook voor Windows en het nieuwe Outlook.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft Outlook, COM Add-in]
tags: [Microsoft Teams, Outlook, Teams-vergadering, invoegtoepassing, COM-invoegtoepassing, agenda, LoadBehavior, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-teams-cache-wissen-nieuwe-teams-windows, teams-client-startproblemen, teams-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker een afspraak plant in Outlook, ontbreekt soms de knop `Teams-vergadering` (of de schuifknop voor online vergaderen). Daardoor kunnen medewerkers geen vergaderlink toevoegen vanuit hun agenda. Dit probleem ontstaat in klassieke Outlook vaak door een uitgeschakelde COM-invoegtoepassing, en in het nieuwe Outlook door een ontbrekende mailboxkoppeling of licentie-instelling.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Knop `Teams-vergadering` ontbreekt in klassieke Outlook | COM-invoegtoepassing `Microsoft Teams Meeting Add-in for Microsoft Office` is uitgeschakeld of staat bij `Uitgeschakelde items` | Activeer de invoegtoepassing opnieuw via `Bestand > Opties > Invoegtoepassingen` |
| Invoegtoepassing schakelt zichzelf telkens weer uit na herstart van Outlook | `LoadBehavior` in het register staat niet op `3`, of Outlook markeert de add-in als traag | Controleer `LoadBehavior` en zet de invoegtoepassing op `Altijd inschakelen` bij trage invoegtoepassingen |
| Invoegtoepassing staat helemaal niet in de lijst van COM-invoegtoepassingen | Teams-vergaderinvoegtoepassing is niet geregistreerd of Teams is niet gestart onder hetzelfde gebruikersprofiel | Sluit Outlook en Teams, start Teams opnieuw en controleer of het pakket `Microsoft Teams Meeting Add-in` aanwezig is |
| Schuifknop `Teams-vergadering` ontbreekt in nieuwe Outlook of Outlook op het web | Gebruiker plant in een lokale agenda (PST/IMAP) in plaats van een Exchange Online-agenda, of mist een Teams-licentie | Controleer of de agenda bij het Microsoft 365-account hoort en verifieer de licentie |

## Stappenplan

1. Stel eerst vast welke Outlook-versie de gebruiker gebruikt: klassieke Outlook (met lint `Bestand`) of het nieuwe Outlook voor Windows / Outlook op het web.
2. Controleer in klassieke Outlook de lijst met uitgeschakelde invoegtoepassingen:
   - Ga naar `Bestand` > `Opties` > `Invoegtoepassingen`.
   - Kies onderaan bij `Beheren` voor `Uitgeschakelde items` en klik op `Start`. Staat de Teams-invoegtoepassing hierin, selecteer deze dan en klik op `Inschakelen`.
   - Kies daarna bij `Beheren` voor `COM-invoegtoepassingen` en klik op `Start`. Vink `Microsoft Teams Meeting Add-in for Microsoft Office` aan en klik op `OK`.
3. Controleer via `Bestand` > `Info` > `Langzame en uitgeschakelde COM-invoegtoepassingen` of Outlook de add-in heeft geblokkeerd. Kies zo nodig `Deze invoegtoepassing altijd inschakelen`.
4. Controleer het actuele laadgedrag van de invoegtoepassing in het gebruikersregister met PowerShell. De waarde `LoadBehavior` hoort `3` te zijn (automatisch laden bij opstarten).

```powershell safe
$pad = 'HKCU:\Software\Microsoft\Office\Outlook\Addins\TeamsAddin.FastConnect'
if (Test-Path $pad) {
    Get-ItemProperty -Path $pad | Select-Object FriendlyName, LoadBehavior, Description
} else {
    Write-Output 'Registersleutel TeamsAddin.FastConnect niet gevonden.'
}
```

5. Sluit Outlook en Microsoft Teams volledig af (ook via het systeemvak rechtsonder in de taakbalk). Start eerst Microsoft Teams opnieuw op, wacht tot de gebruiker volledig is aangemeld en start daarna Outlook.
6. Gebruikt de medewerker een gedeelde mailbox of plant die een afspraak in een verkeerde agenda? Controleer of de geselecteerde agenda gekoppeld is aan het eigen Exchange Online-account met actieve Teams-licentie.
7. Blijft de invoegtoepassing volledig ontbreken op de pc? Controleer via `Instellingen > Apps > Geïnstalleerde apps` of `Microsoft Teams Meeting Add-in for Microsoft Office` is geïnstalleerd en herstel zo nodig de nieuwe Teams-app via `Geavanceerde opties > Herstellen`.

## Voorbeeld

```text output
Melding          : INC-2026-4129
Gebruiker        : R. de Vries (Projectbureau)
Klacht           : Knop 'Teams-vergadering' is verdwenen in Outlook-agenda.

Diagnose:
- Klassieke Outlook voor Microsoft 365 actief.
- PowerShell-controle op HKCU\...\TeamsAddin.FastConnect gaf LoadBehavior : 0.
- In Outlook stond de add-in onder 'Langzame en uitgeschakelde COM-invoegtoepassingen'.

Actie:
- Invoegtoepassing ingesteld op 'Altijd inschakelen'.
- Outlook en Teams afgesloten en in juiste volgorde (eerst Teams, daarna Outlook) herstart.

Resultaat:
- LoadBehavior staat weer op 3.
- Knop 'Teams-vergadering' is direct zichtbaar bij het maken van een nieuwe afspraak.
```

## Veelvoorkomende fouten

- Alleen Outlook herstarten zonder Microsoft Teams volledig uit het systeemvak af te sluiten.
- Vergeten te controleren bij `Uitgeschakelde items` (hard disabled), waardoor de invoegtoepassing bij `COM-invoegtoepassingen` niet eens aan te vinken valt.
- Verwachten dat de knop werkt in een lokaal PST-archief of een extern IMAP-account zonder Exchange Online-mailbox.
- Gebruikers in het nieuwe Outlook laten zoeken naar het menu `Bestand > Opties`, dat in het nieuwe Outlook niet bestaat.

## Controle achteraf

Laat de gebruiker een nieuwe agenda-afspraak openen, op `Teams-vergadering` klikken en controleren of de vergaderlink daadwerkelijk in het uitnodigingsveld verschijnt. Noteer in het ticket welke Outlook-versie is gebruikt en of de invoegtoepassing via herstel of herregistratie weer werkt.

---
id: sd-teams-geluid-delen-presentatie-video
title: Computergeluid meedelen tijdens schermdelen in Microsoft Teams (video/YouTube)
category: servicedesk
subcategory: Microsoft Teams
description: Help gebruikers om systeemgeluid van een video of presentatie zonder echo of stilte mee te delen tijdens een Microsoft Teams-vergadering.
kind: procedure
platform: Microsoft Teams / Windows 11 / macOS
difficulty: beginner
tech: [Microsoft Teams, Windows 11, macOS]
tags: [Microsoft Teams, scherm delen, geluid opnemen, computergeluid, YouTube, PowerPoint, presentatie, vergaderen, audio]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-teams-scherm-delen-zwart-of-geblokkeerd, servicedesk-teams-geluid-echo-microfoon-dempen-diagnose, microsoft-teams-audio-video-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een veelvoorkomende servicedeskklacht tijdens webinars of teamoverleggen is dat deelnemers een gedeelde YouTube-video of PowerPoint-presentatie wel zien, maar het geluid van de video niet horen. Microsoft Teams deelt standaard alleen de microfoon van de presentator en niet het computergeluid, tenzij de presentator deze optie bewust inschakelt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Deelnemers zien de video wel, maar horen geen geluid | Schuifknop `Geluid opnemen` is niet aangezet bij het starten van schermdelen | Zet `Geluid opnemen` aan via het deelmenu of de werkbalk bovenin tijdens het delen |
| Optie `Geluid opnemen` is grijs of niet beschikbaar | Gebruiker deelt via Teams op het web (niet-ondersteunde browser) of gebruikt een verouderde Teams-versie | Schakel over naar de desktop-app van Microsoft Teams |
| Geluid delen werkt niet op macOS | Teams-audiodriver voor schermgeluid is nog niet geïnstalleerd of mist macOS-systeemtoestemming | Installeer de Teams-audiodriver bij de eerste keer aanzetten en geef toestemming in Systeeminstellingen |
| Deelnemers horen het videogedeelte dubbel (echo) | Presentator gebruikt losse speakers in plaats van een headset, waardoor de microfoon het geluid opnieuw opvangt | Laat de presentator een headset gebruiken of de microfoon tijdelijk dempen tijdens het afspelen van de video |
| Video in PowerPoint speelt schokkerig of zonder geluid | Presentator deelt het hele scherm in plaats van `PowerPoint Live` | Adviseer om de presentatie via `PowerPoint Live` te delen voor vloeiende weergave en directe audio |

## Stappenplan

1. Laat de gebruiker in de lopende Teams-vergadering klikken op `Delen` (rechtsboven in de vergaderbalk).
2. Vóór het kiezen van het scherm of venster zet de gebruiker rechtsboven in het deelpaneel de schuifknop `Geluid opnemen` (in het Engels: `Include sound`) aan.
3. Kies daarna het gewenste scherm of het specifieke browservenster waarin de video of presentatie staat.
4. Is de gebruiker al begonnen met schermdelen en vergeten om het geluid aan te zetten?
   - Beweeg de muis naar de bovenrand van het gedeelde scherm zodat de zwevende deelbalk verschijnt.
   - Klik op het pictogram `Computergeluid opnemen` (luidspreker met kruisje) om het geluid alsnog live in te schakelen, zonder het delen te hoeven stoppen.
5. Controleer op Windows 11 of de video niet gedempt staat in de webbrowser of in de Windows-volumemixer (`Instellingen > Systeem > Geluid > Volumemixer`).
6. Controleer met een snelle instructie of het juiste uitvoerapparaat actief is, zodat de presentator het geluid zelf ook via de headset hoort.

```text safe
=== SNELLE CHECKLIST COMPUTERGELUID DELEN IN TEAMS ===
1. Gebruik bij voorkeur de Microsoft Teams desktop-app (niet een willekeurige browser).
2. Klik op 'Delen' en zet 'Geluid opnemen' AAN voordat je het scherm kiest.
3. Draag een headset om echo via de microfoon te voorkomen.
4. Controleer of het browsertabblad en de videospeler (bijv. YouTube) niet op mute staan.
5. Zet het systeemvolume op een normaal niveau (50-70%) en test 5 seconden met een collega.
```

7. Werkt de gebruiker op macOS en vraagt Teams bij het inschakelen van `Geluid opnemen` om een audiodriver? Laat de gebruiker de installatieprompt accepteren (of via beheerder goedkeuren) en herstart Teams indien nodig.

## Voorbeeld

```text output
Melding          : INC-2026-4152
Gebruiker        : L. Janssen (Communicatie)
Klacht           : Tijdens oefenen van personeelsbijeenkomst horen collega's geen geluid bij de promotievideo.

Diagnose:
- Gebruiker deelde een volledig scherm in Microsoft Teams (desktop-app).
- Optie 'Geluid opnemen' stond uit.
- Browser-tabblad speelde geluid wel lokaal af via speakers.

Actie:
- Via zwevende deelbalk bovenin 'Computergeluid opnemen' ingeschakeld.
- Geadviseerd om tijdens de echte sessie een USB-headset te gebruiken tegen echo.

Resultaat:
- Alle testdeelnemers hoorden het videogedeelte helder en synchroon met het beeld.
```

## Veelvoorkomende fouten

- Het microfoonvolume verhogen in de hoop dat de microfoon het geluid uit de laptopspeakers wel opvangt; dit geeft blikkerig geluid en zware echo.
- Een video delen via een enkele app-weergave die geen audio ondersteunt of via Teams op het web in Firefox/Safari.
- Vergeten dat in `Geluid opnemen` al het Windows-systeemgeluid wordt meegestuurd, inclusief meldingstonen van Outlook en binnenkomende Teams-chats; zet daarom meldingen op `Niet storen`.
- Niet vooraf testen met een collega voordat een belangrijke presentatie of webinar begint.

## Controle achteraf

Laat de gebruiker 5 tot 10 seconden van de video afspelen terwijl een collega of servicedeskmedewerker in de vergadering meeluistert. Controleer of het volume in balans is met de spreekstem en of er geen echo optreedt. Leg de korte instructie vast in het ticket zodat de gebruiker dit bij een volgende presentatie zelf kan toepassen.

---
id: sd-teams-presentator-deelnemer-rechten-vergadering
title: Verschil tussen Organisator, Mede-organisator, Presentator en Deelnemer in Teams-vergaderingen
category: servicedesk
subcategory: Microsoft Teams
description: Leg uit welke rechten elke vergaderrol in Microsoft Teams heeft en hoe je rollen aanpast bij problemen met schermdelen of de lobby.
kind: reference
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams, Microsoft 365]
tags: [Microsoft Teams, rollen, organisator, mede-organisator, presentator, deelnemer, vergaderopties, lobby, schermdelen]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-teams-breakout-rooms-apart-vergaderen, servicedesk-teams-scherm-delen-zwart-of-geblokkeerd, servicedesk-teams-vergadering-opname-transcript-toegang]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel vragen op de servicedesk — zoals "ik kan mijn scherm niet delen", "ik kan niemand uit de lobby toelaten" of "de opnameknop is grijs" — blijken geen technische storing te zijn, maar een rechtenkwestie binnen de vergadering. Met een helder overzicht van de vier vergaderrollen in Microsoft Teams kun je gebruikers direct helpen en de juiste persoon (organisator of mede-organisator) de rol laten aanpassen.

## Overzicht van vergaderrollen en rechten

| Actie in vergadering | Organisator | Mede-organisator | Presentator | Deelnemer |
| --- | --- | --- | --- | --- |
| Vergaderopties aanpassen (lobby, microfoon, chat) | Ja | Ja | Nee | Nee |
| Mede-organisatoren aanwijzen | Ja | Nee | Nee | Nee |
| Rollen van anderen wijzigen (Presentator / Deelnemer) | Ja | Ja | Ja (beperkt tot anderen) | Nee |
| Mensen toelaten uit de lobby | Ja | Ja | Ja | Nee |
| Scherm delen en inhoud presenteren | Ja | Ja | Ja | Nee (knop is uitgeschakeld) |
| Opname en transcriptie starten/stoppen | Ja | Ja | Ja | Nee |
| Breakout rooms maken en beheren | Ja | Ja | Nee (tenzij aangewezen als ruimtebeheerder) | Nee |
| Andere deelnemers dempen of verwijderen | Ja | Ja | Ja | Nee |
| Vergadering voor iedereen beëindigen | Ja | Ja | Nee | Nee |

## Stappenplan

1. Vraag bij klachten over ontbrekende knoppen (schermdelen, opname, dempen, lobby) eerst welke rol de gebruiker in de vergadering heeft.
2. Laat de organisator (of een aanwezige presentator) in de vergadering op `Personen` klikken om te zien onder welk kopje de gebruiker staat (`Presentatoren` of `Deelnemers`).
3. Om een deelnemer tijdens de vergadering direct rechten te geven om te presenteren:
   - Klik in het paneel `Personen` op de drie puntjes (`...`) naast de naam van de gebruiker.
   - Kies `Presentator maken` (of omgekeerd `Deelnemer maken` om schermdelen te blokkeren).
4. Om vóór de vergadering rollen en mede-organisatoren in te stellen:
   - De organisator opent de geplande vergadering in de Teams-agenda en kiest `Bewerken` > `Vergaderopties`.
   - Bij `Mede-organisatoren kiezen` kan de organisator collega's uit dezelfde organisatie selecteren (zij moeten eerst als genodigde zijn toegevoegd).
   - Bij `Wie kan presenteren?` kan de organisator kiezen uit `Iedereen`, `Personen in mijn organisatie en gasten`, `Specifieke personen` of `Alleen organisatoren en mede-organisatoren`.
5. Gebruik onderstaande snelle richtlijn bij vragen over grote vergaderingen of externe sprekers.

```text safe
=== RICHTLIJN ROLLEN BIJ GROTE VERGADERINGEN ===
- Organisator / Mede-organisator : Altijd minimaal 2 personen aanwijzen zodat bij ziekte
                                   of afwezigheid de lobby en opties beheerd blijven.
- Wie kan presenteren?           : Zet bij groepen > 15 personen op 'Specifieke personen'
                                   of 'Alleen organisatoren en mede-organisatoren'.
- Externe gastspreker            : Kan tijdens de vergadering door de organisator worden
                                   gepromoveerd naar 'Presentator' (niet naar Mede-organisator).
```

## Voorbeeld

```text output
Melding          : INC-2026-4176
Gebruiker        : K. Bakker (HR)
Klacht           : Kan PowerPoint niet delen tijdens sollicitatiegesprek in Teams; knop 'Delen' is grijs.

Diagnose:
- Vergadering was aangemaakt door collega (organisator) met instelling 'Wie kan presenteren: Alleen ik'.
- Gebruiker K. Bakker nam daardoor deel met de rol 'Deelnemer'.

Actie:
- Organisator via chat laten klikken op 'Personen' > '...' achter K. Bakker > 'Presentator maken'.

Resultaat:
- Knop 'Delen' werd direct actief voor K. Bakker; presentatie kon zonder herstart worden gedeeld.
```

## Veelvoorkomende fouten

- Denken dat een externe gast mede-organisator kan worden; mede-organisatoren moeten altijd uit dezelfde organisatie komen en vooraf zijn uitgenodigd.
- De instelling `Wie kan presenteren?` op `Iedereen` laten staan bij een groot webinar, waardoor willekeurige deelnemers elkaars microfoon kunnen dempen of een scherm kunnen overnemen.
- Een vervangende collega alleen de vergaderlink doorsturen zonder hem mede-organisator te maken, waardoor hij de vergaderopties niet kan wijzigen.
- De servicedesk vragen om iemands rol in een lopende vergadering op afstand aan te passen; dit kan alleen de organisator (of mede-organisator/presentator) binnen de vergadering zelf.

## Controle achteraf

Controleer samen met de gebruiker of de gewenste knop (`Delen`, `Opnemen` of `Lobby`) direct actief is na het wijzigen van de rol. Adviseer organisatoren bij terugkerende grote overleggen om standaard een tweede collega als mede-organisator in te stellen.

---
id: sd-teams-breakout-rooms-apart-vergaderen
title: Breakout rooms (aparte vergaderruimtes) in Teams ondersteunen bij storingen
category: servicedesk
subcategory: Microsoft Teams
description: Los veelvoorkomende problemen met aparte vergaderruimtes (breakout rooms) in Microsoft Teams op voor organisatoren en deelnemers.
kind: troubleshooting
platform: Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft 365]
tags: [Microsoft Teams, breakout rooms, aparte vergaderruimtes, organisator, deelnemers, vergaderen, desktop-app, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [sd-teams-cache-wissen-nieuwe-teams-windows, teams-client-startproblemen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens workshops, trainingen en heidagen gebruiken teams de functie `Aparte vergaderruimtes` (*breakout rooms*) om deelnemers tijdelijk in kleinere groepen op te splitsen. Op de servicedesk komen vaak spoedmeldingen binnen wanneer de knop `Ruimtes` ontbreekt, deelnemers niet naar hun ruimte worden verplaatst of iemand vastloopt bij het terugkeren naar de hoofdvergadering.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Knop `Ruimtes` ontbreekt in de vergaderbalk | Gebruiker is geen organisator, mede-organisator of aangewezen ruimtebeheerder, of gebruikt Teams in een niet-ondersteunde browser/app | Controleer de rol van de gebruiker en laat de organisator de desktop-app van Microsoft Teams gebruiken |
| Gebruiker kan vooraf geen ruimtes aanmaken in de agenda | Vergadering is een kanaalvergadering met beperkingen of nog niet opgeslagen/verzonden, of gebruiker is niet de organisator | Sla de uitnodiging eerst op met genodigden en open de vergadering opnieuw in de Teams-desktop-app |
| Deelnemer wordt niet automatisch naar de breakout room verplaatst | Deelnemer zit via telefoon (inbellen), een verouderde mobiele app of een browser met blokkade | Laat de deelnemer de ruimtes handmatig openen of opnieuw deelnemen via de actuele Teams-app |
| Deelnemer blijft hangen op 'Verbinden...' bij terugkeer naar hoofdvergadering | Korte netwerkonderbreking of vastgelopen client-sessie tijdens ruimtewissel | Laat de deelnemer de vergadering volledig verlaten en opnieuw klikken op de oorspronkelijke vergaderlink |
| Knop `Ruimtes` blijft voor alle gebruikers weg bij een nieuwe organisator | Organisatiebeleid voor vergaderingen staat breakout rooms niet toe voor dit account | Controleer het Teams-vergaderbeleid of escaleer naar de 2e lijn / Microsoft 365-beheer |

## Stappenplan

1. Controleer eerst of de melder de **organisator** (of een door de organisator aangewezen **ruimtebeheerder**) is. Gewone presentatoren en deelnemers zien de knop `Ruimtes` niet.
2. Controleer of de organisator de **Microsoft Teams desktop-app** gebruikt (Windows of macOS). Het aanmaken en beheren van breakout rooms wordt niet ondersteund op mobiele apparaten en is beperkt in de browser.
3. Wil de organisator een collega laten helpen met het indelen van de groepen?
   - Klik in de vergadering op `Ruimtes` > tandwielpictogram (`Ruimte-instellingen`).
   - Zet `Presentatoren toewijzen om ruimtes te beheren` aan en selecteer de gewenste collega's (zij moeten eerst de rol `Presentator` hebben).
4. Wordt een specifieke deelnemer niet naar een ruimte verplaatst?
   - Controleer in het paneel `Ruimtes` of de deelnemer überhaupt aan een ruimte is toegewezen (`Deelnemers toewijzen`).
   - Vraag de organisator om in `Ruimte-instellingen` te controleren of `Deelnemers automatisch verplaatsen naar geopende ruimtes` aanstaat.
   - Laat de deelnemer, als het verplaatsen blijft hangen, de vergadering sluiten en via de agenda-uitnodiging opnieuw deelnemen.
5. Gebruik deze korte herstelchecklist tijdens een lopende workshop waarin direct gehandeld moet worden.

```text safe
=== SPOEDCHECKLIST BREAKOUT ROOMS TIJDENS WORKSHOP ===
1. Organisator zit in Teams desktop-app (niet op mobiel of oude browser).
2. Controleer rol: alleen organisator, mede-organisator of aangewezen ruimtebeheerder ziet 'Ruimtes'.
3. Vastgelopen deelnemer? Laat deelnemer vergadering verlaten en opnieuw openen via agenda.
4. Deelnemer in verkeerde ruimte? Organisator kiest bij 'Ruimtes' > '...' naast naam > verplaatsen.
5. Terugroepen werkt niet? Klik op 'Ruimtes sluiten'; na 10 seconden keren alle deelnemers terug.
```

6. Als het probleem zich al vóór de sessie voordoet bij een organisator die wel de desktop-app gebruikt, controleer dan of Teams up-to-date is en leeg zo nodig de lokale Teams-cache.

## Voorbeeld

```text output
Melding          : INC-2026-4198
Gebruiker        : D. Hendriks (Opleidingen)
Klacht           : Kan tijdens online training geen aparte vergaderruimtes aanmaken; knop 'Ruimtes' is niet zichtbaar.

Diagnose:
- Training was in de agenda gezet door het secretariaat (andere organisator).
- D. Hendriks was wel presentator, maar geen mede-organisator of ruimtebeheerder.

Actie:
- Secretariaat heeft de vergadering geopend en D. Hendriks toegevoegd als mede-organisator.
- D. Hendriks heeft vergadering kort verlaten en opnieuw geopend in de Teams desktop-app.

Resultaat:
- Knop 'Ruimtes' verscheen direct; 4 breakout rooms konden worden aangemaakt en geopend.
```

## Veelvoorkomende fouten

- Een training laten inplannen door het secretariaat zonder de trainer als mede-organisator aan te wijzen, waardoor de trainer op het moment suprême geen ruimtes kan openen.
- Proberen breakout rooms te beheren vanaf een iPad, smartphone of via Teams in de browser.
- De knop `Ruimtes` verwarren met losse Teams-kanalen; chatberichten uit breakout rooms blijven gekoppeld aan de ruimtechat en verschijnen niet automatisch in het hoofdkanaal.
- Vergeten dat deelnemers die via een normaal telefoonnummer inbellen niet automatisch naar breakout rooms kunnen worden verplaatst.

## Controle achteraf

Laat de organisator na het aanpassen van de rol of het herstarten van de client direct testen of de knop `Ruimtes` zichtbaar is en of één testruimte kan worden aangemaakt. Adviseer om bij grote trainingen de ruimtes al een dag van tevoren klaar te zetten in de Teams-agenda.

---
id: sd-teams-externe-chat-federatie-geblokkeerd
title: Kan niet chatten met externe partner in Teams: federatie- en gastenbeleid controleren
category: servicedesk
subcategory: Microsoft Teams
description: Onderzoek waarom een gebruiker niet kan chatten met een externe organisatie in Microsoft Teams en verzamel de juiste gegevens voor 2e-lijns escalatie.
kind: troubleshooting
platform: Microsoft Teams / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Teams, Entra ID, Teams Admin Center]
tags: [Microsoft Teams, externe chat, federatie, External Access, gastenbeleid, domein, blokkade, 2e lijn, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-teams-gasttoegang-externe-vergadering-geblokkeerd, teams-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers willen regelmatig één-op-één chatten of bellen met leveranciers, klanten of ketenpartners via Microsoft Teams. Wanneer de melding verschijnt dat de organisatie het gesprek niet toestaat of dat de externe persoon niet gevonden kan worden, ligt de oorzaak vrijwel altijd in het beleid voor **Externe toegang (federatie)** aan onze kant of aan de kant van de externe organisatie.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Melding `Vanwege wijzigingen in het organisatiebeleid is deze chat niet langer beschikbaar` of `We kunnen geen overeenkomsten vinden` | Domein van de externe partner staat niet op de toegestane lijst (*allow list*) of staat op een blokkadelijst | Controleer het exacte e-maildomein van de partner en verifieer of federatie met dit domein is toegestaan |
| Gebruiker ziet geen externe resultaten bij het zoeken op naam | Zoeken op alleen voor- en achternaam werkt niet voor externe contacten | Laat de gebruiker zoeken op het **volledige e-mailadres** en klikken op `Extern zoeken` |
| Gebruiker kan wel met partner A chatten, maar niet met partner B | Partner B blokkeert zelf externe toegang in zijn eigen Microsoft 365-tenant, of gebruikt een ander domein | Laat de gebruiker navragen bij partner B of externe Teams-communicatie daar openstaat |
| Melding bij chatten met een privé-account (`@gmail.com`, `@outlook.com`) | Communicatie met onbeheerde Teams-consumentenaccounts staat uitgeschakeld in het organisatiebeleid | Leg uit dat consumentenaccounts om veiligheidsredenen geblokkeerd kunnen zijn; adviseer vergaderuitnodiging of zakelijk account |
| Gebruiker probeert iemand toe te voegen aan een Team/kanaal, maar dat lukt niet | Dit valt onder **Gasttoegang (Guest Access)** en niet onder federatie | Controleer het proces voor gasttoegang en escaleer volgens de lokale aanvraagprocedure |

## Stappenplan

1. Laat de gebruiker in Microsoft Teams klikken op `Chat` > `Nieuwe chat` en het **volledige e-mailadres** van de externe contactpersoon intypen (bijvoorbeeld `naam@partnerbedrijf.nl`), zonder spaties.
2. Laat de gebruiker op de optie `Extern zoeken` klikken onder de zoekbalk. Controleer de exacte foutmelding die verschijnt.
3. Maak duidelijk onderscheid tussen twee verschillende functies in Microsoft Teams:
   - **Externe toegang (federatie)**: chatten en bellen met een gebruiker uit een andere organisatie via diens eigen Teams-account, zonder dat die gebruiker lid wordt van onze Teams of bestanden ziet.
   - **Gasttoegang (Guest Access)**: een externe gebruiker als gast toevoegen aan een Team of kanaal in onze tenant (via Microsoft Entra ID).
4. Controleer of andere collega's binnen de organisatie wél kunnen chatten met hetzelfde externe domein. Zo stel je snel vast of het om een gebruikersspecifiek beleid of een organisatiebreed domeinbeleid gaat.
5. Is het externe domein geblokkeerd door ons eigen beleid (bijvoorbeeld een gesloten *allow list*) en is er een zakelijke noodzaak? Verzamel dan alle gegevens voor de 2e lijn / Microsoft 365-beheer volgens het escalatiesjabloon.

```text safe
=== ESCALATIESJABLOON: EXTERNE TEAMS-CHAT (FEDERATIE) ===
Aanvrager (eigen UPN)    : [gebruiker@eigenorganisatie.nl]
Extern e-mailadres       : [contact@partnerdomein.nl]
Extern domein            : [partnerdomein.nl]
Type account extern      : [Zakelijk Microsoft 365 / Onbeheerd consumentenaccount]
Exacte melding in Teams  : [Kopieer exacte tekst of voeg screenshot toe]
Werkt het bij collega's? : [Ja / Nee / Niet getest]
Zakelijke onderbouwing   : [Projectnaam of samenwerkingsverband]
Goedkeuring / Security   : [Akkoord leidinggevende of security indien allow-list wijziging nodig]
```

6. De 2e lijn controleert in het Microsoft Teams Admin Center (`Gebruikers > Externe toegang`) of het domein is toegestaan en of de gebruiker een beleid heeft waarbij externe communicatie is ingeschakeld. Houd er rekening mee dat een wijziging aan **beide** kanten nodig kan zijn als de partner ook met een gesloten domeinlijst werkt.

## Voorbeeld

```text output
Melding          : INC-2026-4214
Gebruiker        : P. Willems (Inkoop)
Klacht           : Kan niet chatten met leverancier (j.smit@leverancier-voorbeeld.nl) in Teams.

Diagnose:
- Gezocht op volledig e-mailadres met 'Extern zoeken'.
- Melding: 'Je kunt dit gesprek niet starten vanwege het beleid van een organisatie.'
- Andere collega op Inkoop krijgt exact dezelfde melding bij @leverancier-voorbeeld.nl.
- Chatten met andere externe partners werkt wel; organisatie gebruikt een domein-allowlist.

Actie:
- Ticket met zakelijke onderbouwing en akkoord afdelingshoofd doorgezet naar 2e lijn M365-beheer
  om domein 'leverancier-voorbeeld.nl' toe te voegen aan Externe toegang.

Resultaat:
- Na goedkeuring en verwerking (propagatietijd ca. 1 uur) kon P. Willems direct chatten met de leverancier.
```

## Veelvoorkomende fouten

- Denken dat de gebruiker zelf een instelling verkeerd heeft staan, terwijl federatie op tenant-niveau wordt beheerd.
- Vergeten dat ook de **andere** organisatie ons domein moet toestaan wanneer beide partijen met een gesloten *allow list* werken.
- Externe chat (federatie) verwarren met Gasttoegang, waardoor onnodig een gastaccount in Entra ID wordt aangevraagd terwijl alleen een chatgesprek nodig was.
- Geen rekening houden met verwerkingstijd: na het aanpassen van federatiebeleid in Teams Admin Center kan het enkele uren duren voordat alle clients de wijziging overnemen.

## Escalatie en afronding

Communiceer duidelijk aan de gebruiker of het om een beveiligingskeuze van de organisatie gaat of om een wijzigingsverzoek voor een extern domein. Na doorvoering door de 2e lijn laat je de gebruiker Teams herstarten en opnieuw zoeken op het volledige e-mailadres om de chat te testen.

---
id: sd-teams-bellen-headset-knoppen-hid-sync
title: Mute- en opneemknop op USB/Jabra/Poly-headset werkt niet synchroon met Microsoft Teams
category: servicedesk
subcategory: Microsoft Teams
description: Los synchronisatieproblemen op wanneer de fysieke mute- of opneemknop van een USB- of Bluetooth-headset niet samenwerkt met Microsoft Teams.
kind: troubleshooting
platform: Windows 11 / Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Windows 11, USB HID]
tags: [Microsoft Teams, headset, Jabra, Poly, mute-knop, opneemknop, HID, Bluetooth, audio, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [microsoft-teams-audio-video-diagnosepad, servicedesk-teams-geluid-echo-microfoon-dempen-diagnose, sd-teams-cache-wissen-nieuwe-teams-windows]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zakelijke headsets (zoals Jabra, Poly of Logitech met Teams-certificering) hebben fysieke knoppen op de oorschelp of kabel om gesprekken op te nemen en de microfoon te dempen. Wanneer het rode lampje op de headset niet meer synchroon loopt met het microfoonpictogram in Microsoft Teams, of de opneemknop niets doet, zorgt dat voor verwarring en onbedoeld meeluisteren tijdens vergaderingen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Audio werkt wel, maar mute- en opneemknop reageren niet in Teams | Headset is verbonden via standaard laptop-Bluetooth in plaats van de meegeleverde USB-dongle | Sluit de officiële USB-dongle van de headset aan en ontkoppel de directe Bluetooth-koppeling met de laptop |
| Knoppen werken niet na een Teams- of Windows-update | Instelling `Apparaatknoppen synchroniseren` staat uit in Teams | Schakel `Apparaatknoppen synchroniseren` in onder `Instellingen > Apparaten` in Teams |
| Knoppen werken alleen in een ander belprogramma (zoals Zoom of softphone) | Conflicterende softphone of tweede browser-tabblad claimt het USB HID-apparaat | Sluit andere belsoftware en controleer de standaard softphone-instelling in Jabra Direct / Poly Lens |
| Mute op de headset dempt geluid wel lokaal, maar Teams blijft op 'niet gedempt' staan | Verouderde headset-firmware of ontbrekende begeleidende software (zoals Jabra Direct / Poly Lens) | Controleer of de headset herkend wordt in de fabrikantsoftware en werk zo nodig de firmware bij |
| Headset valt steeds weg via een USB-hub of monitor | Stroombesparing of instabiele USB-doorvoer via dockingstation/monitor | Sluit de headset of USB-dongle rechtstreeks aan op een USB-poort van de laptop |

## Stappenplan

1. Controleer hoe de headset is aangesloten. Voor volledige Teams-knopsynchronisatie (USB HID) moet een draadloze headset vrijwel altijd via de **meegeleverde USB-dongle** (bijvoorbeeld Jabra Link of Poly BT600/BT700) verbonden zijn, en niet rechtstreeks via de ingebouwde Bluetooth van de laptop.
2. Controleer in Microsoft Teams de instelling voor knopsynchronisatie:
   - Klik rechtsboven op `Instellingen en meer (...)` > `Instellingen` > `Apparaten`.
   - Controleer of onder `Audioapparaten` de headset geselecteerd staat voor zowel **Luidspreker** als **Microfoon**.
   - Scroll omlaag en controleer of `Apparaatknoppen synchroniseren` ingeschakeld staat.
3. Controleer via PowerShell op Windows 11 of de headset correct als audio- en HID-apparaat zonder foutstatus wordt herkend.

```powershell safe
Get-PnpDevice -Class AudioEndpoint, HIDClass -Status OK |
    Where-Object { $_.FriendlyName -match 'Jabra|Poly|Plantronics|Logi|Headset|EPOS|Sennheiser' } |
    Select-Object Class, FriendlyName, Status
```

4. Controleer of er andere communicatie-apps op de achtergrond draaien (zoals een losse VoIP-softphone, Zoom, Webex of een open tabblad met Teams op het web). Sluit deze af, omdat slechts één applicatie tegelijk de HID-knoppen betrouwbaar kan aansturen.
5. Is de fabrikantsoftware geïnstalleerd (zoals `Jabra Direct`, `Poly Lens` of `Logi Tune`)? Open deze tool en controleer:
   - Of de headset op de nieuwste goedgekeurde firmware staat.
   - Of `Microsoft Teams` als voorkeurs-softphone is ingesteld.
6. Sluit de headset of USB-dongle ter test rechtstreeks aan op een vrije USB-poort van de laptop (zonder monitor-USB-hub) en herstart Microsoft Teams volledig.

## Voorbeeld

```text output
Melding          : INC-2026-4239
Gebruiker        : E. Hofman (Verkoop)
Klacht           : Mute-knop op Jabra Evolve2-headset dempt Teams niet meer; lampje blijft groen.

Diagnose:
- Headset was gekoppeld via ingebouwde laptop-Bluetooth; Jabra Link 380 USB-dongle lag in de tas.
- In Teams stond 'Apparaatknoppen synchroniseren' wel aan, maar zonder HID-koppeling werkt dit niet.

Actie:
- Laptop-Bluetoothverbinding met headset verwijderd.
- Jabra Link 380 USB-dongle rechtstreeks in laptop geplaatst.
- In Teams onder 'Instellingen > Apparaten' het audioapparaat omgezet naar 'Jabra Link 380'.

Resultaat:
- Mute-knop en omhoogklappen van de microfoonarm schakelen het mute-icoon in Teams direct mee.
```

## Veelvoorkomende fouten

- Een Bluetooth-headset rechtstreeks met Windows Bluetooth koppelen en verwachten dat alle Teams-gecertificeerde knoppen blijven werken.
- De USB-dongle in een onbetrouwbare USB-poort van een beeldscherm steken, waardoor HID-signalen wegvallen na slaapstand.
- Vergeten dat in Teams bij `Luidspreker` en `Microfoon` hetzelfde headset-profiel gekozen moet zijn (niet `Hands-Free` en `Stereo` door elkaar).
- Firmware-updates uitvoeren zonder lokale rechten of zonder akkoord van werkplekbeheer op beheerde laptops.

## Controle achteraf

Laat de gebruiker in Teams via `Instellingen > Apparaten` een korte **testoproep** doen of samen een kort testgesprek starten. Test zowel het dempen/opheffen met de fysieke headsetknop als het opnemen en ophangen van een gesprek, en controleer of het pictogram in Teams synchroon meebeweegt.

---
id: sd-teams-cache-wissen-nieuwe-teams-windows
title: Cache van de nieuwe Microsoft Teams-client veilig legen op Windows 11
category: servicedesk
subcategory: Microsoft Teams
description: Leeg veilig de lokale cache van de nieuwe Microsoft Teams-app (MSIX) op Windows 11 om hardnekkige weergave-, chat- en aanmeldstoringen op te lossen.
kind: procedure
platform: Windows 11 / Microsoft Teams
difficulty: gemiddeld
tech: [Microsoft Teams, Windows 11, PowerShell]
tags: [Microsoft Teams, nieuwe Teams, cache wissen, LocalCache, MSTeams, MSIX, opnieuw instellen, Windows 11, troubleshooting]
wp: [B1-K1-W2, B1-K1-W3]
related: [teams-client-startproblemen, teams-aanmeldproblemen, sd-teams-achtergrondeffecten-vervagen-ontbreekt]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De nieuwe Microsoft Teams-client op Windows 11 gebruikt een andere mapstructuur (MSIX-pakket) dan de oude klassieke Teams-client (`%AppData%\Microsoft\Teams`). Wanneer gebruikers last hebben van ontbrekende chats, niet-werkende statuslampjes, een wit scherm of vastlopende vergaderingen, biedt het veilig legen van de cache van de nieuwe Teams-app vaak direct herstel zonder dat bestanden of berichten in de cloud verloren gaan.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Chats of kanalen laden niet bij, terwijl Teams op het web wel actueel is | Verouderde of beschadigde lokale Teams-cache | Sluit Teams af en reset de app of leeg de lokale `MSTeams`-cachemap |
| Teams opent met een leeg wit scherm of blijft hangen op het laadscherm | Corrupte lokale WebView2- of clientgegevens in het gebruikersprofiel | Gebruik `Opnieuw instellen` in Windows-instellingen of verwijder de cachemap via PowerShell |
| Status (Beschikbaar / Bezet) of profielfoto's blijven vaststaan | Vastgelopen lokale sessie- en aanwezigheidscache | Leeg de cache en laat de gebruiker opnieuw aanmelden |
| Oude handleiding (`%AppData%\Microsoft\Teams`) vindt de map niet | Werkplek draait de nieuwe Microsoft Teams-client (MSIX) | Gebruik het nieuwe cachepad onder `%LocalAppData%\Packages\MSTeams_8wekyb3d8bbwe` |

## Stappenplan

1. Controleer eerst of het probleem zich alleen in de desktop-app voordoet door de gebruiker kort te laten inloggen op Teams op het web (`teams.microsoft.com`). Werkt het web wel goed, dan zit de oorzaak lokaal op de werkplek.
2. **Methode 1 (aanbevolen via Windows 11-instellingen, geen beheerrechten nodig):**
   - Sluit Microsoft Teams volledig af: klik met rechts op het Teams-pictogram in het systeemvak (rechtsonder) en kies `Afsluiten`.
   - Open Windows `Instellingen` > `Apps` > `Geïnstalleerde apps`.
   - Zoek naar `Microsoft Teams`, klik op de drie puntjes (`...`) en kies `Geavanceerde opties`.
   - Scroll naar `Opnieuw instellen` en klik op de knop `Opnieuw instellen` (bevestig de melding).
   - Start Microsoft Teams opnieuw op en laat de gebruiker zich aanmelden.
3. **Methode 2 (via PowerShell voor snelle controle en opschoning van het lokale cachepad):**
   Sluit eerst het proces `ms-teams` en controleer het exacte cachepad van de nieuwe Teams-client voordat je de inhoud verwijdert.

```powershell safe
Get-Process -Name 'ms-teams' -ErrorAction SilentlyContinue | Select-Object Name, Id
$cachePad = Join-Path $env:LOCALAPPDATA 'Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams'
Test-Path -Path $cachePad
```

4. Alleen wanneer het proces volledig gestopt is en het pad bestaat, leeg je de inhoud van de cachemap:

```powershell caution
Get-Process -Name 'ms-teams' -ErrorAction SilentlyContinue | Stop-Process -Force
$cachePad = Join-Path $env:LOCALAPPDATA 'Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams'
if (Test-Path -Path $cachePad) {
    Get-ChildItem -Path $cachePad -Force | Remove-Item -Recurse -Force
}
```

5. Start Microsoft Teams opnieuw op via het Startmenu. De eerste opstart duurt 15 tot 30 seconden langer omdat de lokale cache schoon wordt opgebouwd.

## Voorbeeld

```text output
Melding          : INC-2026-4261
Gebruiker        : S. Koster (Backoffice)
Klacht           : Nieuwe Teams blijft hangen op leeg scherm; nieuwe chatberichten komen niet binnen.

Diagnose:
- Teams op het web werkte normaal en toonde alle recente berichten.
- Lokale client draaide Microsoft Teams (nieuw) als MSIX-app op Windows 11.

Actie:
- Proces ms-teams afgesloten.
- Via Instellingen > Apps > Geinstalleerde apps > Microsoft Teams > Geavanceerde opties
  gekozen voor 'Opnieuw instellen'.
- Teams opnieuw opgestart en aangemeld met werkaccount.

Resultaat:
- Teams startte binnen 20 seconden schoon op; alle chats, kanalen en agenda zijn weer actueel.
```

## Veelvoorkomende fouten

- De oude map `%AppData%\Microsoft\Teams` legen, terwijl op Windows 11 de nieuwe Teams-client actief is; dat heeft dan geen enkel effect.
- Vergeten om Teams eerst uit het systeemvak af te sluiten, waardoor bestanden in gebruik blijven en de opschoning mislukt met toegangsfouten.
- Bang zijn dat chats of bestanden verdwijnen: alle Teams-berichten, kanalen en bestanden staan in Microsoft 365 (Exchange/SharePoint) en blijven volledig behouden.
- Direct de volledige app verwijderen en herinstalleren terwijl `Opnieuw instellen` in 1 minuut hetzelfde resultaat geeft.

## Controle achteraf

Laat de gebruiker controleren of recente chatberichten, de Teams-agenda en de eigen aanwezigheidsstatus weer direct laden. Vraag ook of de gekozen audio- en video-instellingen onder `Instellingen > Apparaten` nog naar wens staan, omdat lokale apparaatvoorkeuren na een reset soms opnieuw gekozen moeten worden.

---
id: sd-teams-bestand-openen-in-desktop-app
title: Instellen dat Word/Excel-bestanden vanuit Teams standaard openen in de desktop-app
category: servicedesk
subcategory: Microsoft Teams
description: Stel in Microsoft Teams in dat Office-bestanden standaard direct openen in de lokale Word-, Excel- of PowerPoint-desktop-app in plaats van binnen Teams.
kind: procedure
platform: Microsoft Teams / Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, Microsoft 365 Apps, SharePoint]
tags: [Microsoft Teams, desktop-app, Word, Excel, PowerPoint, bestanden openen, standaardinstelling, SharePoint, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [office-cloudlink-openvoorkeur, servicedesk-teams-kanaal-bestanden-sharepoint-koppeling, sd-teams-cache-wissen-nieuwe-teams-windows]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard opent Microsoft Teams Word-, Excel- en PowerPoint-bestanden in een ingebouwde weergave binnen Teams zelf. Voor veel gebruikers mist deze weergave geavanceerde functies zoals macro's, draaitabellen, uitgebreide opmaak of het naast elkaar openen van twee documenten. Met één standaardinstelling in Teams zorg je ervoor dat bestanden voortaan altijd direct in de volledige desktop-app openen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Excel- of Word-bestand opent binnen Teams met beperkte menubalk | Voorkeur voor bestanden openen in Teams staat op `Teams` | Zet de standaardvoorkeur onder `Instellingen > Bestanden en koppelingen` op `Desktop-app` |
| Optie `Desktop-app` is niet zichtbaar of werkt niet | Microsoft 365 desktop-apps zijn niet geïnstalleerd of de gebruiker heeft een web-only licentie | Controleer of Word/Excel lokaal op de pc staan en of de gebruiker is aangemeld met het juiste werkaccount |
| Bestand opent wel in desktop-app, maar als `Alleen-lezen` | Gebruiker heeft alleen leesrechten op het SharePoint-kanaal, of het bestand gebruikt een verouderd bestandsformaat (`.xls`/`.doc`) | Controleer kanaalrechten of laat het bestand converteren naar `.xlsx`/`.docx` |
| Bestand opent vanuit een chatlink toch in de browser | Instelling voor het openen van koppelingen in Office-apps staat nog op browser | Controleer naast de Teams-instelling ook de link-openvoorkeur in Word/Excel/Outlook |

## Stappenplan

1. Laat de gebruiker in de desktop-app van Microsoft Teams rechtsboven klikken op `Instellingen en meer` (de drie puntjes `...` naast de profielfoto) en kiezen voor `Instellingen`.
2. Klik in het linkermenu op `Bestanden en koppelingen` (in oudere versies heette dit `Bestanden`).
3. Ga naar het onderdeel `Voorkeur voor het openen van bestanden` (`Word-, PowerPoint- en Excel-bestanden altijd openen in:`).
4. Wijzig de keuzelijst van `Teams` naar `Desktop-app`. De instelling wordt direct automatisch opgeslagen.
5. Wil de gebruiker incidenteel één bestand toch anders openen (bijvoorbeeld snel bekijken zonder Excel te starten)?
   - Klik in het tabblad `Bestanden` op de drie puntjes (`...`) naast het bestand.
   - Kies `Openen` > `Bewerken in Teams`, `Openen in app` of `Openen in browser`.
6. Controleer bij een gebruiker bij wie `Openen in app` een fout geeft of Microsoft 365 Apps daadwerkelijk lokaal geïnstalleerd zijn op Windows 11.

```powershell safe
Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration' -ErrorAction SilentlyContinue |
    Select-Object ProductReleaseIds, VersionToReport, Platform
```

7. Gebruik deze korte instructie als standaardantwoord voor de Self-Service Portal of e-mailafhandeling.

```text safe
=== KORTE GEBRUIKERSINSTRUCTIE: OPENEN IN DESKTOP-APP ===
1. Open Microsoft Teams op je laptop.
2. Klik rechtsboven op de drie puntjes (...) naast je profielfoto en kies 'Instellingen'.
3. Kies links voor 'Bestanden en koppelingen'.
4. Zet 'Word-, PowerPoint- en Excel-bestanden altijd openen in' op 'Desktop-app'.
5. Sluit het venster; je volgende document opent direct in Word, Excel of PowerPoint.
```

## Voorbeeld

```text output
Melding          : INC-2026-4284
Gebruiker        : A. de Boer (Financien)
Klacht           : Excel-begroting uit Teams-kanaal mist draaitabelopties en opent steeds in Teams zelf.

Diagnose:
- Microsoft 365 Apps (64-bit) is lokaal geinstalleerd en geactiveerd.
- In Teams stond 'Voorkeur voor het openen van bestanden' nog op standaardwaarde 'Teams'.

Actie:
- Samen met gebruiker via Instellingen > Bestanden en koppelingen omgezet naar 'Desktop-app'.

Resultaat:
- Begroting.xlsx opent nu direct in de volledige Excel desktop-app met automatisch opslaan actief.
```

## Veelvoorkomende fouten

- Gebruikers adviseren om bestanden eerst te downloaden naar de map `Downloads` om ze in Excel te kunnen bewerken; hierdoor ontstaan dubbele versies en gaat gezamenlijk bewerken (*co-authoring*) verloren.
- Vergeten dat de instelling per apparaat/Teams-profiel geldt en dus op een nieuwe laptop eenmalig opnieuw gekozen moet worden.
- Denken dat de instelling ook PDF-bestanden in Adobe Acrobat opent; de optie geldt specifiek voor Word-, Excel- en PowerPoint-bestanden.
- Niet controleren of `Automatisch opslaan` linksboven in Word/Excel aanstaat wanneer het bestand vanuit Teams geopend is.

## Controle achteraf

Laat de gebruiker in een Teams-kanaal op een `.xlsx`- of `.docx`-bestand klikken en controleer of het bestand rechtstreeks in de lokale desktop-app opent mét de schuifknop `Automatisch opslaan` ingeschakeld. Sluit het ticket met de korte handleiding voor toekomstig gebruik.

---
id: sd-teams-live-ondertiteling-taal-instellen
title: Live ondertiteling en vergadertranscriptie in het Nederlands instellen in Teams
category: servicedesk
subcategory: Microsoft Teams
description: Schakel live ondertiteling en vergadertranscriptie in Microsoft Teams in en stel de juiste gesproken taal (Nederlands) in voor nauwkeurige tekstweergave.
kind: procedure
platform: Microsoft Teams
difficulty: beginner
tech: [Microsoft Teams, Microsoft 365]
tags: [Microsoft Teams, live ondertiteling, transcriptie, gesproken taal, Nederlands, toegankelijkheid, vergaderen, opname]
wp: [B1-K1-W1, B1-K1-W2]
related: [servicedesk-teams-vergadering-opname-transcript-toegang, microsoft-teams-audio-video-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Live ondertiteling helpt slechthorende collega's, deelnemers in een rumoerige omgeving en meertalige teams om een vergadering goed te volgen. Een veelgehoorde klacht op de servicedesk is dat de ondertiteling of het vergadertranscript "onzin in het Engels" toont terwijl er Nederlands wordt gesproken. Dit komt doordat de **gesproken taal** van de vergadering standaard op Engels staat en apart op Nederlands moet worden ingesteld.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Ondertiteling toont vreemde Engelse woorden terwijl er Nederlands wordt gesproken | De gesproken taal van de vergadering staat nog op `Engels (Verenigde Staten)` | Wijzig de gesproken taal naar `Nederlands (Nederland)` of `Nederlands (België)` |
| Optie `Live ondertiteling inschakelen` is niet zichtbaar of grijs | Organisatiebeleid voor vergaderingen staat live ondertiteling niet toe, of gebruiker gebruikt een niet-ondersteunde browser | Test in de Teams desktop-app en controleer bij aanhouden het Teams-vergaderbeleid |
| Optie `Transcriptie starten` ontbreekt voor een deelnemer | Alleen organisatoren, mede-organisatoren en presentatoren (met juiste licentie/beleid) mogen transcriptie starten | Controleer de vergaderrol van de gebruiker en of transcriptie in het beleid aanstaat |
| Live ondertiteling is na de vergadering nergens meer terug te lezen | Live ondertiteling wordt niet opgeslagen; alleen **Transcriptie** wordt bewaard | Leg het verschil uit en adviseer om vóór de vergadering `Transcriptie starten` te gebruiken |

## Stappenplan

1. **Live ondertiteling inschakelen (individueel per deelnemer):**
   - Klik tijdens een lopende vergadering in de bovenste balk op `Meer (...)` > `Taal en spraak` > `Live ondertiteling tonen` (of `Live ondertiteling inschakelen`).
   - De ondertiteling verschijnt onder in het scherm en is alleen zichtbaar voor de gebruiker die deze aanzet.
2. **De gesproken taal instellen op Nederlands (geldt voor de hele vergadering):**
   - Klik rechtsonder in het ondertitelingsvak op de drie puntjes (`...`) of het tandwielpictogram (`Ondertitelingsinstellingen`) > `Gesproken taal`.
   - Selecteer `Nederlands (Nederland)` (of `Nederlands (België)`) en klik op `Bevestigen`.
   - Let op: het wijzigen van de gesproken taal past de herkenningstaal aan voor **alle** deelnemers met ondertiteling of transcriptie in die vergadering.
3. **Vergadertranscriptie starten (om tekst na afloop op te slaan):**
   - Klik op `Meer (...)` > `Opnemen en transcriberen` > `Transcriptie starten`.
   - Bevestig ook hier direct dat de gesproken taal op `Nederlands` staat, anders wordt het hele verslag in het Engels gegokt.
   - Na afloop van de vergadering vinden deelnemers met toegang het transcript terug in de vergaderchat onder het tabblad `Samenvatting` of `Opnamen en transcripties`.
4. Gebruik dit beknopte overzicht om het verschil tussen ondertiteling en transcriptie helder uit te leggen aan gebruikers.

```text safe
=== VERSCHIL ONDERTITELING VS. TRANSCRIPTIE IN TEAMS ===
- Live ondertiteling : Alleen live zichtbaar voor jezelf; wordt NIET opgeslagen.
- Transcriptie       : Zichtbaar voor iedereen met melding bovenin; wordt WEL opgeslagen
                       bij de vergadering en kan achteraf worden gedownload (.docx / .vtt).
- Gesproken taal     : Moet altijd overeenkomen met de taal die echt wordt gesproken
                       (bijv. Nederlands (Nederland)).
```

## Voorbeeld

```text output
Melding          : INC-2026-4305
Gebruiker        : N. van der Berg (Directiesecretariaat)
Klacht           : Vergadertranscriptie van MT-overleg is volledig onleesbaar Engels.

Diagnose:
- Transcriptie was gestart zonder de gesproken taal aan te passen; standaardwaarde stond op Engels (VS).
- Het overleg werd volledig in het Nederlands gevoerd.

Actie:
- In een korte proefvergadering laten zien hoe via 'Taal en spraak' > 'Gesproken taal'
  eerst 'Nederlands (Nederland)' wordt gekozen en bevestigd.
- Uitgelegd dat de tekst van het reeds afgelopen overleg niet achteraf opnieuw kan worden getranscribeerd
  zonder audio-opname.

Resultaat:
- Tijdens het volgende proefgesprek werd de Nederlandse spraak nauwkeurig en met sprekerherkenning
  vastgelegd in het transcript.
```

## Veelvoorkomende fouten

- Denken dat de taal van de Teams-interface (Nederlands) automatisch betekent dat de spraakherkenning ook op Nederlands staat; de gesproken taal moet vaak apart worden bevestigd.
- Verwachten dat live ondertiteling na afloop van het gesprek ergens als verslag klaarstaat, terwijl alleen `Transcriptie` wordt opgeslagen.
- Door elkaar spreken of een slechte laptopmicrofoon gebruiken, waardoor de spraakherkenning veel fouten maakt ondanks de juiste taalinstelling.
- Vergeten dat voor live vertaalde ondertiteling (bijvoorbeeld Nederlands spreken en Engels meelezen) een aanvullende licentie zoals Teams Premium vereist kan zijn.

## Controle achteraf

Laat de gebruiker in een korte testvergadering `Live ondertiteling` inschakelen, de gesproken taal op `Nederlands (Nederland)` zetten en twee Nederlandse zinnen inspreken. Controleer of de tekst direct en nauwkeurig in het Nederlands verschijnt en sluit het ticket af met een korte samenvatting.
