---
id: servicedesk-outlook-verwijderde-items-herstellen-recoverable
title: Verwijderde e-mails herstellen in Outlook en Herstelbare items
category: servicedesk
subcategory: Microsoft 365
description: Stappenplan om per ongeluk verwijderde e-mails, mappen en agenda-items terug te halen via Verwijderde items en Herstelbare items in Microsoft 365.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft 365, Outlook, Exchange Online]
tags: [outlook, verwijderde items, herstelbare items, recoverable items, deleted items, soft delete, hard delete, e-mail kwijt, owa, exchange online, mailbox herstel, m365]
wp: [B1-K1-W2, B1-K1-W3]
related: [email-outlook-problemen-diagnosepad, servicedesk-outlook-kalender-tijdzone-afspraak-verschoven, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft 365 Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deze procedure herstel je als eerstelijns servicedeskmedewerker per ongeluk verwijderde e-mails, submappen of agenda-items in Outlook (klassiek, nieuw en Outlook op het web) en bepaal je tijdig wanneer escalatie naar Exchange-beheer nodig is.

## Stappenplan met beslismomenten

1. **Verifieer of het item echt verwijderd is of alleen verplaatst.**
   Laat de gebruiker zoeken via de zoekbalk in Outlook op afzender, onderwerp of trefwoord met het bereik ingesteld op `Alle postvakken` of `Huidig postvak`. Controleer ook `Archief`, `Ongewenste e-mail` en eventuele inboxregels.
   - **Beslismoment:** Item gevonden in een andere map → verplaats het terug en schakel een foutieve inboxregel uit. Niet gevonden → ga naar stap 2.

2. **Controleer de map `Verwijderde items` en sorteer op datum.**
   Open `Verwijderde items` in Outlook of Outlook op het web (`outlook.office.com`). Bij een verwijderde submap staat deze vaak ingeklapt onder het pijltje naast `Verwijderde items`.
   - **Beslismoment:** Item of submap zichtbaar → klik rechts, kies `Verplaatsen` en zet het terug in `Postvak IN` of de oorspronkelijke map. Niet zichtbaar → ga naar stap 3.

3. **Open `Herstelbare items` (Soft Delete / Deletions).**
   - In **Outlook op het web / Nieuwe Outlook**: open `Verwijderde items` en klik bovenaan op `Items herstellen die uit deze map zijn verwijderd`.
   - In **Klassieke Outlook**: open tabblad `Map` en klik op `Verwijderde items herstellen` (alleen beschikbaar bij Exchange/Microsoft 365-accounts).
   - **Beslismoment:** Gebruiker werkt via POP/IMAP zonder Exchange → herstelbare items op server bestaan niet; controleer lokale back-up of `.pst`-bestand. Wel Exchange → ga naar stap 4.

4. **Selecteer en herstel de juiste items.**
   Sorteer op `Verwijderd op` of zoek op onderwerp, selecteer de gewenste items, kies `Geselecteerde items herstellen` en bevestig met `OK`. De items keren terug in `Verwijderde items` of direct in de oorspronkelijke map.
   - **Beslismoment:** Item is teruggezet → ga naar de controle achteraf. Item staat niet in `Herstelbare items` → controleer de bewaartermijn in onderstaande tabel en escaleer naar tweedelijns/Exchange-beheer.

| Verwijderstatus | Locatie in Exchange Online | Standaard bewaartermijn | Actie servicedesk |
| --- | --- | --- | --- |
| Normaal verwijderd (`Delete`) | `Verwijderde items` | Afhankelijk van beleid | Zelf terugplaatsen door gebruiker |
| Leeggemaakt of `Shift+Delete` | `Herstelbare items` (`Deletions`) | 14 dagen (max. 30 dagen) | Herstellen via Outlook of OWA |
| Permanent verwijderd uit herstelmap | `Purges` (alleen bij retentie/Hold) | Volgens Microsoft Purview-beleid | Escaleren naar Exchange-beheer |
| Verwijderd in gedeelde mailbox | `Verwijderde items` van gebruiker of gedeelde box | 14–30 dagen | Beide mailboxen controleren via OWA |

5. **Documenteer of escaleer bij verlopen termijn of Purges-herstel.**
   Gebruik het onderstaande overdrachtssjabloon voor het TOPdesk-ticket bij escalatie naar tweedelijns Microsoft 365-beheer.

```text safe
Tickettype: Verzoek / Incident - Herstel verwijderde e-mail (Exchange Online)
Getroffen mailbox: voornaam.achternaam@organisatie.nl (persoonlijk / gedeeld)
Vermiste gegevens: Onderwerp / afzender / mapnaam
Geschat verwijdermoment: DD-MM-JJJJ rond HH:MM
Uitgevoerde eerstelijnsstappen:
- Gezocht in alle mappen, Archief en Ongewenste e-mail (niet gevonden)
- Verwijderde items en ingeklapte submappen gecontroleerd (niet gevonden)
- Herstelbare items (OWA en Outlook desktop) gecontroleerd (niet gevonden)
Verzoek tweedelijn: Controleer Recoverable Items (Purges) / Single Item Recovery of Microsoft Purview-retentie.
```

## Voorbeeld

```text output
Melding: Medewerker heeft per ongeluk een map "Facturen 2026" met Shift+Delete verwijderd.
Actie 1: OWA geopend (outlook.office.com) -> map Verwijderde items was leeg.
Actie 2: Geklikt op "Items herstellen die uit deze map zijn verwijderd".
Resultaat: 18 berichten uit de map gevonden met verwijderdatum 05-12-2026.
Actie 3: Alle 18 berichten geselecteerd -> "Herstellen" gekozen.
Uitkomst: Berichten teruggeplaatst in Postvak IN en opnieuw ondergebracht in map "Facturen 2026".
```

## Veelvoorkomende fouten

- **Alleen zoeken in de lokale Outlook-cache:** In klassieke Outlook met Cached Exchange Mode op 1 jaar zijn oudere items lokaal niet zichtbaar; controleer daarom altijd via Outlook op het web (`outlook.office.com`).
- **Verkeerde mailbox openen bij gedeelde postvakken:** Een uit een gedeelde mailbox verwijderd item komt soms terecht in de map `Verwijderde items` van de gebruiker zelf in plaats van in de gedeelde mailbox.
- **Kiezen voor `Geselecteerde items opschonen` in plaats van herstellen:** De optie `Opschonen` (`Purge`) wist het item direct uit `Deletions`, waardoor eerstelijnsherstel niet meer mogelijk is.
- **Te laat escaleren:** Wacht niet tot de standaard 14-dagenlimiet verstreken is; escaleer direct zodra een kritiek bericht niet in `Herstelbare items` verschijnt.

## Controle achteraf

- Bevestig samen met de gebruiker dat de herstelde e-mails of bijlagen weer te openen zijn in zowel Outlook desktop als OWA.
- Controleer of eventuele inboxregels het bericht niet direct opnieuw verplaatsen of verwijderen.
- Noteer in het ticket welke herstelmethode werkte en sluit de melding met akkoord van de melder.
---
id: servicedesk-outlook-kalender-tijdzone-afspraak-verschoven
title: Verschoven afspraken oplossen door tijdzonefout in Outlook
category: servicedesk
subcategory: Microsoft 365
description: Diagnosepad voor Outlook-agenda-afspraken die een of meer uur te vroeg of te laat staan door afwijkende tijdzone- of zomertijdinstellingen.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft 365, Outlook, Exchange Online, Windows]
tags: [outlook, agenda, kalender, tijdzone, timezone, zomertijd, dst, utc, afspraak verschoven, verkeerde tijd, owa, teams agenda, windows klok]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [email-outlook-problemen-diagnosepad, servicedesk-outlook-verwijderde-items-herstellen-recoverable, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft 365 Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met dit diagnosepad spoor je de oorzaak op wanneer afspraken in Outlook of Microsoft Teams een of meer uren verschoven staan en herstel je consistente tijdzone-instellingen tussen Windows 11, Outlook en de Microsoft 365-mailbox.

## Diagnosestappen met beslismomenten

1. **Bepaal de omvang van de verschuiving.**
   Vraag aan de melder of alle afspraken verschoven zijn, alleen nieuw ontvangen uitnodigingen of alleen reeksen rond de overgang naar zomer- of wintertijd. Vergelijk de tijd in **Outlook desktop**, **Outlook op het web (OWA)** en **Microsoft Teams**.
   - **Beslismoment:** Alleen bij een specifieke externe organisator verschoven → de fout ligt waarschijnlijk bij de tijdzone van de verzender. Alle eigen afspraken verschoven in OWA en desktop → ga naar stap 2.

2. **Controleer de Windows 11-datum, tijd en tijdzone.**
   Open `Instellingen`, kies `Tijd en taal` en open `Datum en tijd`. Controleer of `Tijd automatisch instellen` actief is en of de tijdzone staat op `(UTC+01:00) Amsterdam, Berlijn, Bern, Rome, Stockholm, Wenen` met `Klok automatisch aanpassen voor zomertijd` ingeschakeld.
   - **Beslismoment:** Windows stond op UTC, Londen of een buitenlandse zone na reizen → corrigeer de instelling, klik op `Nu synchroniseren` en herstart Outlook. Stond Windows al goed → ga naar stap 3.

3. **Controleer de tijdzone van de Microsoft 365-mailbox in OWA.**
   Open `outlook.office.com`, klik op het tandwiel `Instellingen`, ga naar `Algemeen` en kies `Taal en tijd`. Controleer of `Huidige tijdzone` gelijk staat aan `(UTC+01:00) Amsterdam, Berlijn, Bern, Rome, Stockholm, Wenen`.
   - **Beslismoment:** OWA staat op UTC of `(UTC-08:00) Pacific Time` → pas dit aan, klik op `Opslaan` en controleer of OWA voorstelt de agendatijden bij te werken. Ga daarna naar stap 4.

4. **Controleer de Outlook-agendainstellingen en tweede tijdzone.**
   In klassieke Outlook: open `Bestand`, `Opties`, `Agenda` en bekijk de sectie `Tijdzones`. In Nieuwe Outlook: open `Instellingen`, `Agenda`, `Weergave`. Controleer of er geen tweede tijdzone als primaire kolom verkeerd gelezen wordt en of `Automatisch aanpassen voor zomertijd` aanstaat.
   - **Beslismoment:** Afwijking blijft bestaan ondanks gelijke instellingen in Windows en OWA, of de melding treft meerdere gebruikers/ruimtemailboxen → escaleer naar tweedelijns Exchange-beheer voor controle van `Get-MailboxRegionalConfiguration`.

| Symptoom | Waarschijnlijke oorzaak | Snelle verificatie | Oplossing |
| --- | --- | --- | --- |
| Alles exact 1 uur verschoven | Zomertijd (DST) uit of UTC-zone in Windows | Windows `Datum en tijd` | Zet tijdzone op Amsterdam + automatische zomertijd |
| Alleen web/Teams wijkt 1–9 uur af | Mailbox-tijdzone in OWA niet ingesteld | OWA `Algemeen` → `Taal en tijd` | Stel OWA-tijdzone in op `UTC+01:00` en sla op |
| Alleen vergaderruimte toont fout tijdstip | Resource mailbox staat op standaard UTC | Controle in OWA of PowerShell | Escaleer naar Exchange-beheer (`Set-MailboxRegionalConfiguration`) |
| Alleen een reeks verschoven na reizen | Reeks aangemaakt in buitenlandse tijdzone | Open reeksdetails in Outlook | Laat organisator reeks opnieuw aanmaken in juiste tijdzone |

5. **Leg bevindingen vast voor het ticket of tweedelijns escalatie.**

```text safe
Tickettype: Incident - Verschoven agendatijden Outlook / M365
Gebruiker / mailbox: voornaam.achternaam@organisatie.nl
Verschuiving: +1 uur / -1 uur / anders (specificeer)
Zichtbaar in: Outlook desktop (ja/nee), OWA (ja/nee), Teams (ja/nee), Mobiel (ja/nee)
Gecontroleerde instellingen:
- Windows 11 tijdzone: (UTC+01:00) Amsterdam, zomertijd AAN
- OWA Taal en tijd: stond op UTC, aangepast naar UTC+01:00
- Outlook Agenda tijdzones: gecontroleerd, geen afwijkende tweede tijdzone
Status / verzoek tweedelijn: Indien ruimtemailbox of tenant-breed, controleer MailboxRegionalConfiguration.
```

## Voorbeeld

```text output
Melding: Alle Teams-afspraken van gebruiker staan sinds terugkomst uit het VK 1 uur te vroeg.
Controle 1: Windows 11 stond op "Tijdzone automatisch instellen" maar nog vast op (UTC+00:00) Dublin, Londen.
Controle 2: OWA stond nog correct op (UTC+01:00) Amsterdam.
Actie: In Windows 11 tijdzone handmatig gezet op (UTC+01:00) Amsterdam, "Nu synchroniseren" uitgevoerd en Outlook + Teams volledig afgesloten en herstart.
Resultaat: Testafspraak om 14:00 verschijnt bij zowel organisator als deelnemer weer exact om 14:00.
```

## Veelvoorkomende fouten

- **Outlook niet volledig herstarten:** Na een tijdzonewijziging in Windows blijft de oude offset vaak actief in het werkgeheugen totdat zowel Outlook als Teams via het systeemvak echt zijn afgesloten.
- **Alleen lokaal aanpassen en OWA vergeten:** Wanneer de mailbox op de server op UTC blijft staan, blijven uitnodigingen vanuit Teams of mobiele apparaten een uur afwijken.
- **Eenmalige afspraken handmatig verschuiven voordat de tijdzone klopt:** Als de gebruiker afspraken met de hand verzet en daarna de tijdzone corrigeert, verschuiven de afspraken opnieuw in de verkeerde richting.
- **Vergeten dat VPN-locaties automatische tijdzone kunnen beïnvloeden:** Een VPN-tunnel naar het buitenland kan bij ingeschakelde automatische tijdzone de Windows-klok ongemerkt verzetten.

## Controle achteraf

- Plan samen met de gebruiker een korte testafspraak en controleer of start- en eindtijd identiek zijn in Outlook desktop, OWA en Microsoft Teams.
- Verifieer dat een collega op een andere werkplek dezelfde aanvangstijd ziet.
- Controleer een bestaande terugkerende afspraak in de komende week om zeker te weten dat de reeks correct wordt weergegeven.
---
id: servicedesk-teams-geluid-echo-microfoon-dempen-diagnose
title: Geluid, echo en gedempte microfoon diagnosticeren in Teams
category: servicedesk
subcategory: Microsoft 365
description: Systematisch diagnosepad voor ontbrekend geluid, hinderlijke echo en een gedempte of geblokkeerde microfoon in Microsoft Teams op Windows 11.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft 365, Teams, Windows]
tags: [teams, geluid, audio, echo, microfoon, mute, dempen, headset, bluetooth, hands-free, privacy, geluidsinstellingen, testgesprek]
wp: [B1-K1-W1, B1-K1-W2]
related: [microsoft-teams-audio-video-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-outlook-kalender-tijdzone-afspraak-verschoven]
status: practice
errorcodes: []
source: Microsoft 365 Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met dit diagnosepad los je als servicedeskmedewerker snel veelvoorkomende audioproblemen in Microsoft Teams op, zoals een microfoon die niet werkt of op dempen blijft staan, ontbrekend geluid of hinderlijke echo tijdens vergaderingen.

## Diagnosestappen met beslismomenten

1. **Bepaal of het probleem hardware, Windows of Teams betreft.**
   Controleer eerst fysieke knoppen: heeft de headset een inline mute-knop (rood lampje), omhooggeklapte microfoonarm of functietoets (`Fn` + microfoon-icoon) op de laptop?
   - **Beslismoment:** Fysieke mute stond aan → schakel uit en test opnieuw. Fysiek in orde → ga naar stap 2.

2. **Controleer de audio-apparaatkeuze in Microsoft Teams.**
   Open in Teams de drie puntjes naast het profielicoon, kies `Instellingen` en klik op `Apparaten`. Controleer of `Luidspreker` en `Microfoon` allebei naar dezelfde actieve headset verwijzen en niet naar de dockingstation-monitor of laptopmicrofoon.
   - **Beslismoment:** Gebruiker heeft een Bluetooth-headset met twee profielen (`Stereo` en `Hands-Free AG Audio`) → kies bij zowel luidspreker als microfoon het gecertificeerde headsetprofiel of schakel over naar de USB-dongle voor stabiel geluid. Ga naar stap 3.

3. **Controleer Windows 11-privacyrechten en het invoerniveau.**
   Open Windows `Instellingen`, ga naar `Privacy en beveiliging` en kies `Microfoon`. Controleer of `Microfoontoegang` en `Bureaublad-apps toegang geven tot uw microfoon` aanstaan. Controleer onder `Systeem` → `Geluid` of de microfoon niet op 0% of gedempt staat.
   - **Beslismoment:** Microfoon werkt wel in Windows-geluidstest maar niet in Teams → test Teams via Edge op `teams.microsoft.com`. Werkt het daar wel, wis dan de Teams-cache of herstel de app via Windows `Geïnstalleerde apps`.

4. **Isoleer en verhelp echo tijdens een vergadering.**
   Echo ontstaat bijna altijd bij de deelnemer bij wie het geluid uit de luidsprekers terug de microfoon in gaat, of wanneer twee mensen in dezelfde ruimte met open microfoon deelnemen.
   - Laat collega's in dezelfde ruimte hun laptopmicrofoon en -luidspreker dempen en één vergaderapparaat gebruiken.
   - Schakel in Teams onder `Instellingen` → `Apparaten` de optie `Ruisonderdrukking` in op `Automatisch` of `Hoog`.
   - **Beslismoment:** Echo verdwijnt zodra een specifieke deelnemer dempt → het probleem zit aan de kant van die deelnemer (luidsprekervolume verlagen of headset gebruiken).

| Symptoom | Meest waarschijnlijke oorzaak | Controlepunt | Directe oplossing |
| --- | --- | --- | --- |
| Niemand hoort gebruiker, balk beweegt niet | Hardware-mute of Windows-privacy blokkeert | Headset-LED + Windows Privacy | Dempen opheffen en microfoontoegang inschakelen |
| Gebruiker hoort zichzelf met vertraging | Andere deelnemer gebruikt open speakers | Deelnemers één voor één dempen | Headset gebruiken of ruisonderdrukking op Hoog |
| Blikkerig geluid of wegvallende spraak | Bluetooth schakelt tussen Stereo en Hands-Free | Teams `Instellingen` → `Apparaten` | USB-dongle gebruiken of zelfde profiel kiezen |
| Wel geluid in YouTube, niet in Teams | Verkeerde uitvoer in Teams gekozen | Teams `Apparaten` → `Luidspreker` | Juiste headset selecteren en `Testgesprek voeren` |

5. **Voer het Teams-testgesprek uit en documenteer het ticket.**
   Klik onder `Instellingen` → `Apparaten` op `Testgesprek voeren`, spreek een korte zin in en luister of de opname helder en zonder echo terugkomt.

```text safe
Tickettype: Incident - Microsoft Teams audio / microfoon / echo
Werkplek & randapparatuur: Windows 11 laptop + headset (merk/model + USB/Bluetooth)
Klacht: Geen microfoon / geen geluid / echo in vergadering
Uitgevoerde diagnose:
- Fysieke mute-knop en microfoonarm gecontroleerd
- Windows 11 Privacy (Microfoon) en Geluid-invoerniveau gecontroleerd
- Teams Apparaten: Luidspreker en Microfoon gelijkgezet op actieve headset
- Teams Testgesprek uitgevoerd: opname helder hoorbaar (ja/nee)
Vervolgactie: Opgelost in eerstelijn / Escaleer voor defecte headset of driverherstel.
```

## Voorbeeld

```text output
Melding: Gebruiker kan in Teams niet gehoord worden; microfoonicoon staat niet op dempen.
Stap 1: Headset (Jabra Evolve2 40 USB) had geen rood mute-lampje en arm stond omlaag.
Stap 2: In Teams -> Instellingen -> Apparaten stond Microfoon op "Intel Smart Sound" en Luidspreker op monitor-HDMI.
Stap 3: Beide aangepast naar "Jabra Evolve2 40" en Windows-standaardapparaat gelijkgesteld.
Stap 4: Testgesprek uitgevoerd: stemopname kwam luid en zonder ruis terug.
```

## Veelvoorkomende fouten

- **Alleen het Windows-volume controleren en Teams overslaan:** Teams gebruikt eigen apparaatinstellingen die afwijken van het Windows-standaardapparaat zodra een dockingstation of monitor wordt aangesloten.
- **Echo zoeken bij de persoon die de echo hoort:** Als gebruiker A zichzelf terughoort, wordt de echo vrijwel altijd veroorzaakt door de microfoon en luidsprekers van gebruiker B.
- **Bluetooth-headset zonder meegeleverde USB-dongle koppelen:** Rechtstreekse Windows-Bluetooth geeft vaker conflicten tussen `Stereo` en `Hands-Free`; de zakelijke USB-dongle lost dit meestal direct op.
- **Vergeten een tweede browser- of mobiele sessie te sluiten:** Deelnemen via zowel laptop als telefoon in dezelfde vergadering veroorzaakt directe rondzingende echo.

## Controle achteraf

- Laat de gebruiker een `Testgesprek voeren` in Teams voltooien en bevestig dat zowel microfoon als luidspreker groen aangeven.
- Controleer na het opnieuw aansluiten van het dockingstation of de gekozen headset geselecteerd blijft.
- Noteer merk en aansluittype van de headset in het ticket voor snellere hulp bij herhaalde meldingen.
---
id: servicedesk-onedrive-account-ontkoppelen-opnieuw-koppelen
title: OneDrive-account veilig ontkoppelen en opnieuw koppelen
category: servicedesk
subcategory: Microsoft 365
description: Veilige procedure om de OneDrive-client op Windows 11 te ontkoppelen, synchronisatiefouten te herstellen en zonder dataverlies opnieuw te koppelen.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft 365, OneDrive, Windows]
tags: [onedrive, ontkoppelen, unlink, opnieuw koppelen, synchronisatie, sync fout, reset, bestanden op aanvraag, files on demand, sharepoint, referentiebeheer, windows 11]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-edge-chrome-wachtwoorden-bladwijzers-overzetten, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft 365 Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deze procedure los je vastgelopen OneDrive-synchronisatie, aanmeldlussen of foutieve accountkoppelingen op Windows 11 veilig op door het account te ontkoppelen en opnieuw te koppelen zonder lokale bestanden te verliezen.

## Stappenplan met beslismomenten

1. **Controleer eerst op niet-gesynchroniseerde lokale wijzigingen.**
   Klik op het blauwe OneDrive-wolkje in het systeemvak en bekijk alle meldingen met een rood kruisje of de status `Wijzigingen verwerken`. Open ook `onedrive.com` in de browser om te controleren of recente bestanden al in de cloud staan.
   - **Beslismoment:** Er zijn lokaal bewerkte bestanden die nog niet online staan → kopieer die bestanden eerst naar een tijdelijke back-upmap (bijvoorbeeld `C:\Temp\Backup-OneDrive`) voordat je verdergaat. Alles veilig online of geback-upt → ga naar stap 2.

2. **Ontkoppel de pc via de OneDrive-instellingen.**
   Klik op het OneDrive-icoon in het systeemvak, open het tandwiel `Instellingen`, ga naar tabblad `Account` en klik op `Deze pc ontkoppelen`. Bevestig met `Account ontkoppelen`.
   - **Beslismoment:** De instellingen openen niet omdat de client vastloopt → voer eerst een reset uit via `Win+R` met `%localappdata%\Microsoft\OneDrive\onedrive.exe /reset`. Start OneDrive na 1 minuut niet vanzelf op, start dan `%localappdata%\Microsoft\OneDrive\onedrive.exe`.

3. **Ruim verouderde aanmeldgegevens op bij aanmeldproblemen.**
   Open `Configuratiescherm` → `Referentiebeheer` → `Windows-referenties` en verwijder oude vermeldingen met `OneDrive Cached Credential`. Controleer in Windows `Instellingen` → `Accounts` → `Toegang tot werk of school` of het werkaccount nog actief is.
   - **Beslismoment:** Gebruiker krijgt nog steeds MFA- of tokenfouten → meld het werkaccount opnieuw aan of escaleer naar tweedelijns werkplekbeheer voor Entra ID-apparaatstatus.

4. **Koppel het OneDrive-account opnieuw en kies de juiste map.**
   Start OneDrive, meld aan met het zakelijke e-mailadres en doorloop MFA. Wanneer OneDrive de maplocatie toont en meldt dat de map al bestaat:
   - Kies `Deze map gebruiken` als de lokale map schoon is en bij hetzelfde account hoort.
   - Hernoem de oude map eerst (bijvoorbeeld naar `OneDrive - Organisatie_oud`) als er veel conflictbestanden of corrupte cache in zaten, zodat OneDrive schoon opnieuw opbouwt.

| Situatie vooraf | Aanbevolen mapkeuze bij herkoppelen | Risico bij verkeerde keuze |
| --- | --- | --- |
| Vastgelopen sync, map verder schoon | `Deze map gebruiken` | Onnodig opnieuw downloaden bij nieuwe map |
| Veel `- kopie` conflictbestanden of verkeerd account | Oude map hernoemen en schone map laten aanmaken | Dubbele bestanden terug uploaden naar cloud |
| Lokale bestanden nog niet geüpload | Eerst apart back-uppen, daarna schoon koppelen | Overschrijven of tijdelijk onvindbaar zijn van werk |
| Gekoppelde SharePoint-bibliotheken weg | Opnieuw koppelen via knop `Synchroniseren` of `Snelkoppeling toevoegen` | Gebruiker mist teammappen in Verkenner |

5. **Controleer bekende mappen en noteer het resultaat in het ticket.**
   Controleer onder `Instellingen` → `Synchroniseren en back-up maken` → `Back-up beheren` of `Bureaublad`, `Documenten` en `Afbeeldingen` volgens organisatiebeleid weer actief zijn en of `Bestanden op aanvraag` aanstaat.

```text safe
Tickettype: Incident - OneDrive synchronisatie hersteld (ontkoppelen / koppelen)
Gebruiker: voornaam.achternaam@organisatie.nl
Symptoom vooraf: Vastgelopen sync / aanmeldlus / rode foutmelding op OneDrive-icoon
Veiligheidscheck: Niet-gesynchroniseerde bestanden gecontroleerd (wel/geen tijdelijke back-up nodig)
Uitgevoerde acties:
- OneDrive ontkoppeld via Instellingen -> Account -> Deze pc ontkoppelen
- OneDrive Cached Credentials opgeruimd in Windows Referentiebeheer
- Opnieuw aangemeld, Bestanden op aanvraag en Back-up beheren (Bureaublad/Documenten) geverifieerd
Resultaat: Status "Uw bestanden zijn gesynchroniseerd", testbestand succesvol online zichtbaar.
```

## Voorbeeld

```text output
Melding: OneDrive blijft hangen op "Wijzigingen verwerken" met 42 openstaande items.
Stap 1: Via onedrive.com gecontroleerd; 2 lokale Word-bestanden waren nieuwer en eerst gekopieerd naar C:\Temp\OneDrive-Backup.
Stap 2: OneDrive ontkoppeld via Instellingen -> Account -> Deze pc ontkoppelen.
Stap 3: Oude OneDrive-referenties verwijderd uit Windows Referentiebeheer en client opnieuw aangemeld.
Stap 4: Gekozen voor "Deze map gebruiken"; binnen 3 minuten meldde OneDrive "Uw bestanden zijn gesynchroniseerd".
Stap 5: De 2 back-upbestanden vergeleken, gecontroleerd online en tijdelijke back-upmap opgeruimd.
```

## Veelvoorkomende fouten

- **De lokale OneDrive-map handmatig weggooien voordat OneDrive ontkoppeld is:** Als OneDrive nog actief is, interpreteert de client het verwijderen als een echte verwijderactie en wist de bestanden ook in de cloud.
- **Vergeten te controleren op SharePoint-bibliotheken:** Na ontkoppelen verdwijnen handmatig gesynchroniseerde SharePoint-mappen vaak uit de Verkenner-zijbalk en moeten ze opnieuw gekoppeld worden.
- **Gebruik van `/reset` zonder de gebruiker te informeren over herindexeren:** Direct na een reset toont OneDrive korte tijd veel activiteit terwijl bestandsstatussen opnieuw worden vergeleken; dit verbruikt geen dubbele opslag maar kost enkele minuten.
- **Tijdelijke back-up laten staan met gevoelige data:** Ruim een tijdelijke back-upmap op `C:\Temp` pas op na verificatie, maar laat deze nooit permanent achter.

## Controle achteraf

- Maak een leeg testbestand aan in `Documenten`, wacht op het groene vinkje of wolk-icoon en controleer binnen 30 seconden of het zichtbaar is op `onedrive.com`.
- Verifieer dat `Bureaublad` en `Documenten` weer alle verwachte bestanden bevatten.
- Controleer de beschikbare schijfruimte en bevestig dat `Bestanden op aanvraag` is ingeschakeld zodat de SSD niet volloopt.
---
id: servicedesk-edge-chrome-wachtwoorden-bladwijzers-overzetten
title: Bladwijzers en wachtwoorden overzetten tussen Edge en Chrome
category: servicedesk
subcategory: Werkplekondersteuning
description: Stappenplan om bladwijzers en opgeslagen wachtwoorden veilig en volgens beveiligingsbeleid over te zetten tussen Google Chrome en Microsoft Edge op Windows 11.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft Edge, Google Chrome, Windows]
tags: [edge, chrome, browser, bladwijzers, favorieten, bookmarks, wachtwoorden, passwords, importeren, exporteren, csv, html, werkplekmigratie, profiel]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-onedrive-account-ontkoppelen-opnieuw-koppelen, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft 365 Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met deze procedure zet je bij een werkplekvervanging of browseroverstap bladwijzers (favorieten) en toegestane opgeslagen wachtwoorden veilig over tussen Google Chrome en Microsoft Edge, met aandacht voor organisatiebeleid en gegevensbescherming.

## Stappenplan met beslismomenten

1. **Controleer eerst het beveiligingsbeleid van de organisatie.**
   Vraag of de organisatie een centrale wachtwoordmanager gebruikt (zoals Bitwarden, KeePass of 1Password) en of Intune/GPO het opslaan of exporteren van browserwachtwoorden blokkeert.
   - **Beslismoment:** Wachtwoordbeheer in de browser is door beleid geblokkeerd → zet alleen bladwijzers over en begeleid de gebruiker naar de officiële wachtwoordmanager. Wel toegestaan → ga naar stap 2.

2. **Kies de voorkeursmethode: directe browserimport (van Chrome naar Edge).**
   Sluit Google Chrome volledig af. Open Microsoft Edge, meld aan met het zakelijke Microsoft 365-profiel en ga naar `edge://settings/profiles/importBrowsingData`.
   - Klik op `Browsergegevens importeren`, kies `Google Chrome` en selecteer het juiste Chrome-profiel.
   - Vink alleen de benodigde onderdelen aan (`Favorieten of bladwijzers` en indien toegestaan `Opgeslagen wachtwoorden`) en klik op `Importeren`.
   - **Beslismoment:** Import geslaagd en alles staat in Edge → ga direct naar stap 5 voor synchronisatie en controle. Gebruiker stapt over van Edge naar Chrome of vervangt een oude laptop → ga naar stap 3.

3. **Zet bladwijzers over via een HTML-exportbestand (universeel).**
   - In **Chrome**: open `chrome://bookmarks`, klik rechtsboven op de drie puntjes en kies `Bladwijzers exporteren` (`bookmarks.html`).
   - In **Edge**: open `edge://favorites`, klik op de drie puntjes en kies `Favorieten exporteren`.
   - Importeer het `.html`-bestand in de doelbrowser via hetzelfde menu (`Bladwijzers/Favorieten importeren`).

4. **Zet wachtwoorden alleen handmatig via CSV over als directe import niet kan.**
   - Exporteer in de bronbrowser via `chrome://password-manager/settings` of `edge://wallet/passwords` naar een `.csv`-bestand (vereist Windows-aanmeldbevestiging).
   - Importeer dit `.csv`-bestand direct in de doelbrowser.
   - **Cruciaal beslismoment (beveiliging):** Een wachtwoorden-CSV is volledig onversleuteld. Verwijder het `.csv`-bestand **direct** na import met `Shift+Delete` en leeg de Prullenbak. Stuur het bestand nooit via e-mail of Teams.

| Migratiemethode | Ondersteunde data | Geschikt voor | Beveiligingsrisico |
| --- | --- | --- | --- |
| Directe Edge-import (`importBrowsingData`) | Bladwijzers, wachtwoorden, extensies | Chrome → Edge op dezelfde pc | Laag (geen platte tekst op schijf) |
| Cloud-sync met werkprofiel (Entra ID) | Bladwijzers, instellingen, wachtwoorden | Laptopvervanging binnen Edge | Laag (versleutelde profielsync) |
| HTML-export (`bookmarks.html`) | Alleen bladwijzers en mapstructuur | Elke browser en nieuwe laptop | Laag (geen wachtwoorden) |
| CSV-export en -import | Wachtwoorden in platte tekst | Noodgeval of overstap Edge → Chrome | Hoog — direct permanent verwijderen |

5. **Schakel zakelijke profielsynchronisatie in en registreer de overdracht.**
   Controleer in Edge onder `edge://settings/profiles/sync` of synchronisatie actief staat op het zakelijke account, zodat bladwijzers bij een volgende laptopwissel automatisch meeverhuizen.

```text safe
Tickettype: Verzoek - Browsergegevens overzetten (Chrome / Edge)
Gebruiker: voornaam.achternaam@organisatie.nl
Richting: Google Chrome -> Microsoft Edge (of vice versa)
Overgezette onderdelen: Bladwijzers (ja/nee), Wachtwoorden (ja/nee, conform beleid)
Gebruikte methode: Directe import / HTML-export / CSV-export
Beveiligingscheck: Tijdelijke exportbestanden (CSV/HTML) permanent verwijderd uit Downloads en Prullenbak (ja/n.v.t.)
Profielsync gecontroleerd: Zakelijk Edge-profiel gesynchroniseerd (ja/nee)
```

## Voorbeeld

```text output
Melding: Medewerker stapt over van Google Chrome naar Microsoft Edge als standaardbrowser.
Stap 1: Beleid gecontroleerd; geen externe wachtwoordmanager verplicht, directe Edge-import toegestaan.
Stap 2: Chrome afgesloten, Edge geopend en aangemeld met werkaccount.
Stap 3: Via edge://settings/profiles/importBrowsingData gekozen voor Chrome -> Profiel 1 (Favorieten + Wachtwoorden).
Stap 4: Werkbalk Favorieten ingeschakeld (Ctrl+Shift+B) en 3 veelgebruikte webapplicaties getest.
Uitkomst: Alle 64 bladwijzers en opgeslagen logins werkten direct in Edge zonder los CSV-bestand.
```

## Veelvoorkomende fouten

- **CSV-wachtwoordbestand in `Downloads` of OneDrive laten staan:** Als `Downloads` of `Bureaublad` via OneDrive gesynchroniseerd wordt, belandt een onversleuteld wachtwoordbestand in de cloud. Sla tijdelijke exports nooit in een gesynchroniseerde map op en wis direct met `Shift+Delete`.
- **Bronbrowser open laten tijdens directe import:** Als Chrome nog op de achtergrond draait, kan Edge de lokale database soms niet lezen en mislukt de import stilzwijgend.
- **Importeren in het verkeerde browserprofiel:** Controleer eerst of de gebruiker is ingelogd met het zakelijke profiel en niet met een gast- of privéprofiel, anders komen bedrijfsbladwijzers in een privéaccount terecht.
- **Vergeten de favorietenbalk zichtbaar te maken:** Gebruikers denken vaak dat bladwijzers verdwenen zijn terwijl alleen de balk verborgen staat (`Ctrl+Shift+B` maakt deze direct zichtbaar).

## Controle achteraf

- Druk op `Ctrl+Shift+B` en controleer samen met de gebruiker of de bladwijzers en mappen compleet in de favorietenbalk staan.
- Laat de gebruiker inloggen op twee veelgebruikte webapplicaties om te bevestigen dat opgeslagen inloggegevens werken.
- Controleer de map `Downloads` en de Prullenbak om er zeker van te zijn dat er geen `.csv`- of `.html`-exportbestanden zijn achtergebleven.
