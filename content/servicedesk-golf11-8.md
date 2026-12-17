---
id: digibord-interactief-scherm-klaslokaal
title: Interactief scherm of digibord in een klaslokaal ondersteunen
category: servicedesk
subcategory: onderwijs
description: Behandelt veelvoorkomende problemen met beeld, aanraking en koppeling van digiborden.
kind: troubleshooting
platform: Windows 11, interactieve schermen
difficulty: beginner
tech: [Digibord, HDMI, USB-touch, Windows 11]
tags: [digibord, interactief scherm, touch, hdmi, klaslokaal, onderwijs, kalibreren, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Microsoft Support | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een digibord of interactief scherm bestaat uit twee losse verbindingen: beeld (meestal HDMI of DisplayPort) en aanraking (meestal een aparte USB-kabel). Met dit diagnosepad bepaal je snel welke van de twee faalt, zodat een docent de les niet hoeft te onderbreken.

## Diagnose per symptoom

| Symptoom | Waarschijnlijke oorzaak | Eerste actie |
| --- | --- | --- |
| Geen beeld, scherm meldt geen signaal | Verkeerde ingang gekozen of losse kabel | Kies de juiste ingang met de afstandsbediening en druk de HDMI-kabel opnieuw aan |
| Beeld klopt, aanraking werkt niet | USB-touchkabel los of niet aangesloten op de pc | Controleer de USB-kabel naar de lespc |
| Aanraking reageert op het verkeerde scherm of op de verkeerde plek | Meerdere schermen, touch gekoppeld aan het verkeerde scherm | Kalibreer en koppel touch opnieuw |
| Beeld is afgesneden of onscherp | Verkeerde resolutie of schaling | Stel de native resolutie van het scherm in |
| Docent ziet alleen een spiegeling | Weergavemodus op dupliceren | Kies uitbreiden of dupliceren met Win + P |

## Stappen

1. Vraag welke lespc of laptop gebruikt wordt en of het scherm eerder werkte.
2. Controleer beide kabels: HDMI voor beeld en USB voor aanraking. Zonder de USB-kabel werkt het beeld wel, maar niet de touch.
3. Kies met Win + P de juiste weergavemodus.
4. Open het tabblad Beeldscherm in Instellingen en kies bij Beeldschermresolutie de aanbevolen waarde.
5. Kalibreer de aanraking met het hulpprogramma voor tabletinstellingen:

```text
control.exe tabletpc.cpl
```

6. Kies bij Instellen het scherm dat aanraking moet ontvangen en volg de aanwijzingen.
7. Werkt het scherm nog niet, probeer een andere HDMI-kabel en een andere lespc voordat je het scherm laat vervangen.

## Escaleren

Heeft het scherm een eigen besturingssysteem of firmware-update, laat die dan alleen door de beheerder of leverancier uitvoeren. Noteer merk, type en serienummer in het ticket.

## Controle achteraf

- De docent ziet beeld op de juiste resolutie.
- Een vingeraanraking komt aan op de plek waar het scherm wordt aangeraakt.
- Beide kabels zitten vast en het ticket vermeldt wat is aangepast.

---
id: chromebook-onderwijs-ondersteunen
title: Chromebooks in het onderwijs ondersteunen: aanmelden, updates en powerwash
category: servicedesk
subcategory: onderwijs
description: Beschrijft de basis van beheerde Chromebooks en hoe je de meest gemelde problemen oplost.
kind: troubleshooting
platform: ChromeOS
difficulty: beginner
tech: [ChromeOS, Google Admin-console, Powerwash]
tags: [chromebook, chromeos, powerwash, onderwijs, aanmelden, updates, beheerd, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Google Chromebook Help | https://support.google.com/chromebook/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheerde Chromebook is aan de organisatie gekoppeld via de Google Admin-console. Beleid, apps en toegang komen vanuit de beheerder, de meeste gebruikersgegevens staan in de cloud. Dat maakt herstel eenvoudig, maar je moet weten wat je wel en niet lokaal kunt doen.

## Veelvoorkomende meldingen

| Melding | Eerste actie |
| --- | --- |
| Leerling kan niet aanmelden | Controleer wifi, accountstatus en wachtwoord in de Admin-console |
| Chromebook is traag | Sluit tabbladen, herstart en controleer vrije opslagruimte |
| Update ontbreekt | Ga naar Instellingen, Over ChromeOS en kies Controleren op updates |
| Beleid of app ontbreekt | Controleer of het apparaat in de juiste organisatie-eenheid staat |
| Apparaat blijft hangen | Houd de aan-uitknop ingedrukt en start opnieuw op |

## Stappen

1. Controleer de wifiverbinding en of het apparaat is ingeschreven op de naam van de school.
2. Bevestig dat het account actief is. Een geschorst account geeft een aanmeldfout, hoe vaak het wachtwoord ook wordt ingevuld.
3. Zoek het apparaat in de Admin-console op serienummer en controleer de organisatie-eenheid en de laatste synchronisatie.
4. Start een update via Instellingen, Over ChromeOS. Een Chromebook dat zijn einddatum voor updates heeft bereikt, krijgt geen updates meer en moet worden vervangen.
5. Herstart het apparaat voordat je verder gaat.

## Powerwash

Een powerwash wist alle lokale gegevens en zet het apparaat terug naar fabrieksinstellingen. Doe dit alleen als de gebruiker niets lokaal heeft staan, zoals bestanden in Downloads.

1. Druk op het aanmeldscherm op Ctrl + Alt + Shift + R.
2. Kies Opnieuw starten en daarna Powerwash.
3. Meld je na de herstart opnieuw aan. Een ingeschreven apparaat schrijft zich opnieuw in bij de organisatie.

## Controle achteraf

- De gebruiker kan zich aanmelden en ziet de goede apps en bladwijzers.
- Het apparaat staat in de juiste organisatie-eenheid in de Admin-console.
- Er is genoteerd of een powerwash is uitgevoerd en of lokale gegevens zijn verloren.

---
id: google-workspace-gmail-drive-ondersteuning
title: Gmail en Google Drive ondersteunen in een Google Workspace-organisatie
category: servicedesk
subcategory: onderwijs
description: Geeft eerstelijnsoplossingen voor mail-, deel- en synchronisatieproblemen in Google Workspace.
kind: troubleshooting
platform: Google Workspace
difficulty: beginner
tech: [Gmail, Google Drive, Google Workspace]
tags: [gmail, google drive, workspace, delen, synchronisatie, opslag, mail, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Google Workspace Help | https://support.google.com/a/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers van Google Workspace melden meestal drie soorten problemen: mail die niet aankomt, bestanden die niemand kan openen en mappen die niet synchroniseren. Dit artikel geeft een vaste volgorde voor de eerstelijns controle.

## Diagnose

| Melding | Waarschijnlijke oorzaak | Eerste actie |
| --- | --- | --- |
| Mail komt niet aan | Mailbox vol, filter of verkeerde ontvanger | Controleer opslag, Spam en filters |
| Bestand kan niet worden geopend | Geen toegang tot het bestand | Vraag de eigenaar de rechten aan te passen |
| Delen met een externe is niet mogelijk | Beleid van de organisatie beperkt extern delen | Controleer het deelbeleid met de beheerder |
| Drive voor desktop synchroniseert niet | Aanmelding verlopen of schijf vol | Meld opnieuw aan en controleer vrije ruimte |
| Opslag is vol | Gedeelde of grote bestanden tellen mee | Bekijk het opslaggebruik en ruim grote bestanden op |

## Stappen

1. Controleer eerst of het probleem in de browser ook optreedt. Treedt het alleen in een app op, dan ligt de oorzaak bij die app.
2. Open bij mailproblemen Instellingen, Filters en geblokkeerde adressen, en controleer of een filter berichten verbergt.
3. Laat de gebruiker zoeken in Spam en Prullenbak. Een verwijderd bericht staat daar enige tijd.
4. Controleer bij een bestand wie de eigenaar is en welk toegangsniveau is ingesteld: lezer, opmerkingen of bewerker.
5. Bij synchronisatieproblemen: sluit Drive voor desktop, start het opnieuw en meld je zo nodig opnieuw aan.
6. Kom je er niet uit, vraag de beheerder om in de Admin-console de gebruiker en de e-maillogboeken te controleren.

## Let op

Verwijder nooit gegevens om opslagruimte vrij te maken zonder de gebruiker te laten bevestigen wat weg mag. Een bestand dat uit de Prullenbak wordt verwijderd, is meestal niet terug te halen.

## Controle achteraf

- De gebruiker kan de mail ontvangen of het bestand openen.
- De deelrechten zijn zo nauw mogelijk ingesteld.
- Het ticket noemt de oorzaak en wie de rechten heeft aangepast.

---
id: zoom-webex-client-externe-vergadering
title: Zoom- of Webex-client problemen bij een externe vergadering
category: servicedesk
subcategory: vergaderen
description: Helpt gebruikers die via een andere vergaderapp dan Teams moeten deelnemen aan een externe vergadering.
kind: troubleshooting
platform: Windows 11, macOS
difficulty: beginner
tech: [Zoom, Webex, Windows 11]
tags: [zoom, webex, vergadering, extern, camera, microfoon, browser, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Zoom Support | https://support.zoom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een klant of leverancier nodigt een medewerker uit voor een vergadering in Zoom of Webex, terwijl de organisatie zelf Teams gebruikt. Dit artikel helpt de servicedesk de gebruiker op tijd in de vergadering te krijgen, binnen de regels van de organisatie.

## Eerst vaststellen

| Vraag | Waarom |
| --- | --- |
| Is de app toegestaan op het zakelijke apparaat? | Niet elke organisatie staat externe clients toe |
| Is de client geinstalleerd of wordt de browser gebruikt? | Bepaalt de aanpak |
| Staan vergader-ID en toegangscode in de uitnodiging? | Zonder die gegevens is deelname vaak niet mogelijk |
| Is de camera of microfoon geblokkeerd? | Meest voorkomende oorzaak van geen beeld of geluid |

## Stappen

1. Laat de gebruiker de koppeling uit de uitnodiging openen. Kies in de browser de optie om deel te nemen zonder de app te installeren als de organisatie geen installatie toestaat.
2. Meldt de vergadering dat de organisator de gebruiker nog moet toelaten, dan zit de gebruiker in de wachtruimte en is dat geen storing.
3. Controleer op Windows bij Instellingen, Privacy en beveiliging, of Camera en Microfoon zijn toegestaan voor de browser of de app.
4. Kies binnen de vergadering het juiste apparaat voor microfoon, luidspreker en camera in de audio-instellingen.
5. Sluit andere apps die de camera gebruiken, zoals een openstaande Teams-vergadering.
6. Lukt delen van het scherm niet op macOS, controleer dan de toestemming voor schermopname bij Privacy en beveiliging.
7. Blokkeert een firewall of proxy de verbinding, vraag dan de netwerkbeheerder om de verbinding toe te staan. Gebruik daarvoor de lijst van de leverancier, niet een eigen aanname.

## Beveiligingsadvies

Laat gebruikers alleen koppelingen van bekende organisatoren openen. Een onverwachte uitnodiging met een inlogscherm is mogelijk phishing.

## Controle achteraf

- De gebruiker neemt deel met beeld en geluid.
- Er is geen onnodige software geinstalleerd.
- Het ticket noemt of een browser of de app is gebruikt.

---
id: beheerde-ipad-onderwijs-zorg
title: Beheerde iPads in onderwijs en zorg ondersteunen
category: servicedesk
subcategory: mobiel
description: Legt uit hoe beheerde iPads werken en hoe je apps, aanmelding en resetproblemen afhandelt.
kind: troubleshooting
platform: iPadOS
difficulty: gemiddeld
tech: [iPadOS, MDM, Apple Business Manager, Apple School Manager]
tags: [ipad, mdm, beheerd, onderwijs, zorg, activeringsslot, apps, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Scholen en zorginstellingen zetten iPads in die centraal worden beheerd met een MDM-oplossing. De beheerder bepaalt welke apps en instellingen op het apparaat staan. De servicedesk moet weten wat zij zelf kan oplossen en wat via de beheerder loopt.

## Hoe beheer werkt

| Onderdeel | Functie |
| --- | --- |
| Apple School Manager of Apple Business Manager | Koppelt apparaten en apps aan de organisatie |
| MDM-oplossing | Stuurt apps, instellingen en opdrachten naar de iPad |
| Beheerd Apple-account | Account van de organisatie, geen persoonlijk account |
| Toezicht (supervised) | Geeft de organisatie meer controle, zoals het wissen van een toegangscode op afstand |

## Veelgemelde problemen

1. App ontbreekt: controleer in de MDM-oplossing of de app aan het apparaat of de groep is toegewezen en of de licentie beschikbaar is.
2. Aanmelden lukt niet: controleer of het beheerde account actief is en of het wachtwoord moet worden vernieuwd.
3. iPad is vergrendeld door een vergeten toegangscode: haal de code op afstand weg via de MDM-oplossing als het apparaat onder toezicht staat. Anders is een herstel via een computer nodig, waarbij gegevens verloren gaan.
4. iPad vraagt om het Apple-account van de vorige gebruiker: dit is het activeringsslot. Een beheerder kan het bij apparaten onder toezicht met MDM omzeilen. Zonder die mogelijkheid niet zelf proberen te omzeilen.
5. iPad moet naar fabrieksinstellingen: laat een reset via de MDM-oplossing uitvoeren, zodat het apparaat opnieuw wordt ingeschreven.

## Waarschuwing

Het wissen van een iPad via Instellingen, Algemeen, iPad terugzetten, Wis alle inhoud en instellingen, verwijdert alle lokale gegevens. Doe dit alleen na bevestiging van de gebruiker en de beheerder. In de zorg kunnen lokaal opgeslagen gegevens onder privacyregels vallen.

## Controle achteraf

- De iPad staat weer als beheerd in de MDM-oplossing.
- De juiste apps zijn aanwezig en de gebruiker kan aanmelden.
- Het ticket noemt of een reset is uitgevoerd en door wie.

---
id: adobe-licentie-aanmelden-bedrijfsaccount
title: Adobe Acrobat en Creative Cloud aanmelden met een bedrijfsaccount
category: servicedesk
subcategory: software
description: Behandelt licentiemeldingen en het verschil tussen persoonlijke en zakelijke Adobe-accounts.
kind: troubleshooting
platform: Windows 11, macOS
difficulty: beginner
tech: [Adobe Acrobat, Creative Cloud, Adobe Admin Console]
tags: [adobe, acrobat, creative cloud, licentie, aanmelden, bedrijfsaccount, abonnement, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Adobe Help Center | https://helpx.adobe.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Adobe-software werkt met een aanmelding. Meldingen als "licentie verlopen" of "geen abonnement" komen vaak doordat de gebruiker is aangemeld met het verkeerde account. Dit artikel helpt je het goede account te kiezen en te bepalen wanneer de beheerder moet ingrijpen.

## Accounttypes

| Type | Beheerd door | Gebruik |
| --- | --- | --- |
| Persoonlijk Adobe-account | Gebruiker zelf | Eigen abonnement, niet voor zakelijk gebruik |
| Zakelijk account (Enterprise of Federated ID) | Organisatie via de Adobe Admin Console | Licentie wordt door de organisatie toegewezen |

Heeft hetzelfde e-mailadres zowel een persoonlijk als een zakelijk profiel, dan vraagt Adobe bij het aanmelden welk account de gebruiker wil gebruiken. Kiest de gebruiker het verkeerde, dan blijft de software in proefmodus of zonder licentie.

## Stappen

1. Vraag welke melding verschijnt en bij welke app: Acrobat, Photoshop of een andere Creative Cloud-app.
2. Laat de gebruiker afmelden. In Acrobat gebeurt dat via het menu Help, Afmelden. In de Creative Cloud-app kies je het profiel en daarna Afmelden.
3. Meld opnieuw aan en kies het zakelijke account (de optie voor Bedrijf of school).
4. Controleer bij de beheerder of de gebruiker een product heeft toegewezen gekregen in de Adobe Admin Console. Zonder toewijzing is aanmelden zinloos.
5. Laat de beheerder de licentie toewijzen als die ontbreekt of vervallen is. De servicedesk wijst zelf geen licenties toe, tenzij dat is afgesproken.
6. Herstart de app en controleer of de melding verdwenen is.

## Waarschuwing

Vraag nooit naar het wachtwoord van de gebruiker. Laat de gebruiker zelf aanmelden en gebruik de beheerder voor het toewijzen van licenties.

## Controle achteraf

- De app toont geen licentiemelding meer.
- De gebruiker is aangemeld met het zakelijke account.
- De beheerder heeft de toewijzing bevestigd en het ticket noemt welke licentie is gebruikt.

---
id: windows-10-einde-ondersteuning-gebruikers
title: Windows 10 einde ondersteuning: gebruikersvragen en vervanging afhandelen
category: servicedesk
subcategory: werkplek
description: Legt uit wat het einde van ondersteuning betekent en hoe de servicedesk vervangingsvragen afhandelt.
kind: concept
platform: Windows 10, Windows 11
difficulty: beginner
tech: [Windows 10, Windows 11, TPM, Secure Boot]
tags: [windows 10, einde ondersteuning, windows 11, upgrade, tpm, vervanging, esu, servicedesk]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Microsoft Windows | https://www.microsoft.com/windows | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De algemene ondersteuning van Windows 10 is op 14 oktober 2025 gestopt. Sindsdien krijgen gewone Windows 10-apparaten geen beveiligingsupdates meer. Gebruikers stellen daardoor vragen: werkt mijn pc nog, moet ik upgraden en wanneer krijg ik een nieuwe laptop? Dit artikel helpt je consistent te antwoorden.

## Wat het betekent

| Vraag | Antwoord |
| --- | --- |
| Stopt de pc direct? | Nee, hij blijft werken |
| Wat verandert er? | Er komen geen gewone beveiligingsupdates meer, dus het risico op misbruik neemt toe |
| Is er een uitzondering? | Microsoft biedt betaalde Extended Security Updates aan, zie de actuele voorwaarden bij Microsoft |
| Kan ik upgraden? | Alleen als de hardware voldoet aan de eisen van Windows 11 |

## Hardware controleren

Windows 11 vraagt onder meer een ondersteunde processor, TPM 2.0 en Secure Boot. Controleer dat met PowerShell of met de app PC Health Check.

```powershell
Get-Tpm
Confirm-SecureBootUEFI
```

`Get-Tpm` toont of een TPM aanwezig en klaar is. `Confirm-SecureBootUEFI` geeft True als Secure Boot aan staat en een foutmelding op een apparaat zonder UEFI.

## Stappen voor de servicedesk

1. Stel vast welke Windows-versie de gebruiker heeft via Instellingen, Systeem, Info.
2. Controleer of de hardware voldoet aan de eisen voor Windows 11.
3. Voldoet het apparaat, plan dan de upgrade volgens het beleid van de organisatie, bij voorkeur via de beheerder.
4. Voldoet het apparaat niet, registreer een vervangingsaanvraag en noteer het apparaattype en het serienummer.
5. Raad gebruikers niet aan om de controle op eisen te omzeilen. Zo'n installatie is niet ondersteund en kan updates missen.
6. Laat de gebruiker voor de upgrade of vervanging een back-up of OneDrive-synchronisatie controleren.

## Controle achteraf

- Het apparaat draait Windows 11 of staat op de vervangingslijst.
- De gebruiker weet wanneer de overgang plaatsvindt.
- Het ticket noemt de hardwarecontrole en de gekozen route.

---
id: voip-bureautelefoon-registreert-niet
title: VoIP-bureautelefoon registreert niet of geeft geen kiestoon
category: servicedesk
subcategory: telefonie
description: Geeft een eerstelijns diagnosepad voor vaste IP-toestellen, van kabel en PoE tot registratie.
kind: troubleshooting
platform: VoIP-telefoon, Ethernet
difficulty: gemiddeld
tech: [VoIP, SIP, PoE, VLAN]
tags: [voip, bureautelefoon, sip, poe, kiestoon, registratie, vlan, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een IP-telefoon heeft pas een kiestoon als het toestel stroom heeft, een netwerkverbinding in het juiste VLAN en een geslaagde registratie bij de telefooncentrale. Dit diagnosepad volgt die volgorde.

## Diagnose

| Symptoom | Waarschijnlijke oorzaak |
| --- | --- |
| Scherm blijft zwart | Geen PoE of defecte kabel |
| Toestel start, maar meldt geen netwerk | Poort of VLAN is niet goed ingesteld |
| Toestel heeft een IP-adres, maar meldt niet geregistreerd | Verkeerde gegevens of centrale niet bereikbaar |
| Geregistreerd, maar geen kiestoon of geluid | Probleem met de gesprekscontrole of het geluid |

## Stappen

1. Controleer het scherm. Blijft het zwart, probeer een andere netwerkkabel en een andere poort.
2. Heeft het toestel geen eigen voeding, controleer dan of de switchpoort PoE levert. Op een Cisco-switch controleer je dat met:

```text
show power inline
```

3. Controleer of de poort omhoog is en in het juiste VLAN staat:

```text
show interfaces status
```

4. Bekijk in het menu van de telefoon de netwerkstatus: IP-adres, VLAN en status van de registratie. De menunaamgeving verschilt per fabrikant.
5. Is er geen IP-adres, controleer dan of de DHCP-server het toestel een adres geeft in het telefonie-VLAN.
6. Heeft het toestel een IP-adres, maar geen registratie, controleer dan of de telefooncentrale bereikbaar is en of het toestel is aangemaakt met het juiste nummer. Dat doet de telefoniebeheerder.
7. Zit de telefoon achter een pc, controleer dan of de pc niet de enige verbinding gebruikt. Verbind het toestel rechtstreeks met de wandpoort voor een test.
8. Herstart het toestel door de netwerkkabel los en vast te zetten.

## Waarschuwing

Voer geen fabrieksreset van een toestel uit zonder overleg met de telefoniebeheerder. Het toestel kan daarna zijn configuratie kwijt zijn en moet opnieuw worden ingericht.

## Controle achteraf

- Het toestel toont het juiste nummer en meldt zich als geregistreerd.
- Er is kiestoon en een testgesprek in beide richtingen lukt.
- Het ticket noemt de oorzaak, bijvoorbeeld kabel, PoE of centrale.

---
id: simkaart-pin-puk-geblokkeerd
title: Simkaart geblokkeerd: pincode en PUK-code afhandelen
category: servicedesk
subcategory: telefonie
description: Beschrijft hoe je een geblokkeerde simkaart veilig deblokkeert of laat vervangen.
kind: procedure
platform: iOS, Android
difficulty: beginner
tech: [Simkaart, PIN, PUK, Mobiele telefonie]
tags: [simkaart, pin, puk, geblokkeerd, mobiel, abonnement, eSIM, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Apple Support | https://support.apple.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een simkaart wordt vergrendeld nadat de gebruiker te vaak een foute pincode intypt. Daarna vraagt de telefoon om de PUK-code. Met dit artikel help je de gebruiker de simkaart deblokkeren, zonder de PUK-code onnodig te verspreiden.

## Hoe het werkt

| Situatie | Gevolg |
| --- | --- |
| Foute PIN, meestal drie keer | De simkaart vraagt om de PUK-code |
| Foute PUK, vaak tien keer | De simkaart is definitief geblokkeerd en moet worden vervangen |
| Telefoon vraagt PIN na elke herstart | De simkaartvergrendeling staat aan |

Het aantal pogingen kan per operator verschillen. Vraag dat na bij de aanbieder voordat de gebruiker blijft proberen.

## Stappen

1. Controleer de identiteit van de beller volgens het beleid van de servicedesk voordat je iets met de simkaart doet.
2. Laat de gebruiker stoppen met raden van de PIN. Elke foute poging kost een kans.
3. Zoek de PUK-code op in het beheerportaal van de mobiele aanbieder, of vraag de contractbeheerder erom. De PUK staat soms ook op de plastic kaart waarin de simkaart zat.
4. Laat de gebruiker de PUK zelf invoeren op de telefoon en daarna een nieuwe pincode kiezen.
5. Noteer de PUK-code niet in het ticket. Vermeld alleen dat de simkaart is gedeblokkeerd.
6. Is de simkaart definitief geblokkeerd, bestel dan een vervangende simkaart of eSIM bij de aanbieder. Het nummer blijft meestal behouden.
7. Is de gebruiker op reis, bepaal dan of een tijdelijke oplossing nodig is, zoals een andere simkaart.

## Voorkomen

- Leg uit dat de pincode van de simkaart een andere code is dan de toegangscode van het toestel.
- Kies bij het vervangen van de simkaart een pincode die de gebruiker kan onthouden.

## Controle achteraf

- De telefoon heeft netwerkbereik en de gebruiker kan bellen.
- De PUK-code staat niet in het ticket of in een chatbericht.
- Bij vervanging is de oude simkaart geblokkeerd of uitgeschreven.

---
id: nummerbehoud-porteren-zakelijk
title: Nummerbehoud bij overstap van zakelijk mobiel abonnement
category: servicedesk
subcategory: telefonie
description: Legt uit hoe nummerporteren werkt en welke gegevens de servicedesk daarvoor nodig heeft.
kind: procedure
platform: Mobiele telefonie
difficulty: gemiddeld
tech: [Nummerbehoud, Porteren, Mobiele abonnementen]
tags: [nummerbehoud, porteren, mobiel nummer, zakelijk abonnement, overstap, simkaart, aanbieder, servicedesk]
wp: [B1-K1-W3, P2-K1-W1]
status: general
source: Autoriteit Consument en Markt | https://www.acm.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een overstap naar een andere mobiele aanbieder wil een organisatie vaak de telefoonnummers houden. Dat heet nummerbehoud of porteren. De nieuwe aanbieder regelt de overdracht, maar heeft gegevens nodig van de huidige abonnementshouder. De servicedesk verzamelt die tijdig.

## Benodigde gegevens

| Gegeven | Toelichting |
| --- | --- |
| Gegevens van de abonnementshouder | Bedrijfsnaam en klantnummer bij de huidige aanbieder |
| Te porteren nummers | Lijst met alle mobiele nummers |
| Huidige aanbieder en contractvorm | Voor de planning van de overdracht |
| Simkaartnummer of contractgegevens | Wordt soms gevraagd als extra controle |
| Contactpersoon met bevoegdheid | Alleen een bevoegde persoon mag de aanvraag doen |
| Gewenste datum | Afstemmen op de einddatum van het huidige contract |

## Stappen

1. Controleer wie bevoegd is om de overstap aan te vragen en leg die opdracht vast.
2. Verzamel de lijst met nummers en zoek bij de huidige aanbieder de contractgegevens op.
3. Controleer de einddatum van het huidige contract. Zeg het oude abonnement niet op voordat de nieuwe aanbieder de overdracht heeft bevestigd, anders kan een nummer vervallen.
4. Dien de aanvraag in bij de nieuwe aanbieder, die de overdracht met de oude aanbieder regelt.
5. Plan met de nieuwe aanbieder een overdrachtsmoment, bij voorkeur buiten kantooruren, en informeer de gebruikers.
6. Zorg dat gebruikers de nieuwe simkaart of eSIM tijdig hebben en weten wanneer ze die moeten plaatsen.
7. Test na de overdracht bellen, sms en mobiele data, en bel een testnummer.

## Let op

Tijdens de overdracht kan het nummer kort onbereikbaar zijn. Meld dit aan afdelingen met een piketdienst en regel een alternatief.

## Controle achteraf

- Alle nummers zijn actief bij de nieuwe aanbieder.
- Het oude abonnement is correct beeindigd.
- Het ticket noemt de datum van de overdracht en eventuele afwijkende nummers.
