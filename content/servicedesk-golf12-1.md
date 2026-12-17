---
id: sd-fin2-edge-profiel-synchronisatie-bladwijzers
title: Microsoft Edge-profiel en favorieten herstellen of synchroniseren na laptopwissel
category: servicedesk
subcategory: Browsers en webapps
description: Herstel verdwenen Microsoft Edge-favorieten en browserinstellingen na een laptopwissel of herinstallatie door het juiste werkprofiel en profielsynchronisatie te controleren.
kind: troubleshooting
platform: Windows 11 / Microsoft Edge
difficulty: beginner
tech: [Microsoft Edge, Microsoft Entra ID, Windows 11]
tags: [Microsoft Edge, bladwijzers, favorieten, profiel, synchronisatie, laptopwissel, werkaccount, browserherstel, bookmarks, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-fin2-pdf-standaard-app-verandert-steeds-edge, onedrive-sync-servicedesk, teams-aanmeldproblemen]
status: unverified
errorcodes: []
---

## Doel

Na een laptopwissel, nieuwe Windows-installatie of heraanmelding melden gebruikers regelmatig dat al hun favorieten (bladwijzers), opgeslagen tabbladen of extensies in Microsoft Edge zijn verdwenen. In de meeste gevallen zijn de gegevens niet verloren, maar is Edge gestart met een leeg of verkeerd profiel of staat de synchronisatie met het zakelijke Microsoft 365-account uit. Met dit artikel herstel je de favorieten veilig en controleer je of de synchronisatie weer actief is.

> [!VERIFIEER]
> Organisaties kunnen via Microsoft Intune of Group Policy bepaalde onderdelen van Edge-synchronisatie (zoals wachtwoorden of extensies) blokkeren. Controleer altijd het lokale werkplekbeleid voordat je instellingen aanpast.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Favorietenbalk is leeg na eerste keer openen op nieuwe laptop | Gebruiker is niet aangemeld bij het zakelijke Edge-profiel of zit in `Profiel 1` | Klik rechtsboven op het profielicoon en meld aan met het zakelijke account |
| Werkaccount is wel zichtbaar, maar synchronisatie staat op `Uit` of `Gepauzeerd` | Synchronisatie is niet ingeschakeld of aanmeldtokens moeten worden vernieuwd | Open `edge://settings/profiles/sync` en schakel synchronisatie voor `Favorieten` in |
| Favorieten op oude laptop staan niet in de cloud | Synchronisatie was op de oude laptop nooit ingeschakeld of door beleid geblokkeerd | Exporteer favorieten vanaf de oude laptop naar een HTML-bestand en importeer ze |
| Gebruiker ziet privéfavorieten in plaats van zakelijke bladwijzers | Persoonlijk Microsoft-account is gekoppeld als actief Edge-profiel | Maak een apart werkprofiel aan en schakel over naar het zakelijke account |

## Stappenplan

1. **Controleer het actieve Edge-profiel**: klik rechtsboven in Microsoft Edge op het ronde profielicoon. Controleer of het zakelijke e-mailadres zichtbaar is en of daaronder `Synchronisatie is ingeschakeld` staat.
2. **Schakel profielsynchronisatie in**: ga naar `edge://settings/profiles/sync` in de adresbalk. Controleer of de schakelaar bij `Favorieten` aan staat. Als er een knop `Synchronisatie inschakelen` of `Opnieuw aanmelden` staat, klik hierop en voltooi de MFA-aanmelding.
3. **Controleer de synchronisatiestatus**: open `edge://sync-internals` (alleen-lezen diagnostische pagina) om te zien of `Transport State` actief is en of `Bookmarks` zonder fouten wordt opgehaald.
4. **Controleer of lokale favorieten nog op de oude werkplek staan**: als de oude laptop nog beschikbaar is (of er een gebruikersprofiel-back-up bestaat), controleer dan of het lokale `Bookmarks`-bestand aanwezig is met onderstaand alleen-lezen PowerShell-commando.

```powershell safe
$edgeUserData = Join-Path $env:LOCALAPPDATA "Microsoft\Edge\User Data"
Get-ChildItem -Path $edgeUserData -Filter "Bookmarks" -Recurse -ErrorAction SilentlyContinue |
    Select-Object FullName, Length, LastWriteTime
```

5. **Exporteer en importeer favorieten via HTML (veiligste herstelmethode)**:
   - Open op de oude laptop in Microsoft Edge het favorietenbeheer met `Ctrl+Shift+O`.
   - Klik op de drie puntjes (`...`) rechtsboven in het menu en kies `Favorieten exporteren`.
   - Sla het HTML-bestand op in OneDrive van de gebruiker zodat het direct op de nieuwe laptop beschikbaar is.
   - Open op de nieuwe laptop `Ctrl+Shift+O`, klik op `...` en kies `Favorieten importeren` -> `HTML-bestand met favorieten`.
6. **Zet de favorietenbalk zichtbaar**: als de favorieten wel geïmporteerd zijn maar niet bovenaan zichtbaar zijn, druk dan op `Ctrl+Shift+B` om de favorietenbalk weer te tonen.

## Voorbeeld

```text output
Ticketnummer  : M2612-0418
Aanmelder     : J. Vermeer (Verkoop)
Melding       : "Na mijn nieuwe laptop zijn al mijn bladwijzers in Edge verdwenen."

Diagnose:
- Op nieuwe laptop stond Edge ingelogd als lokaal 'Profiel 1' zonder werkaccount.
- Op oude laptop (nog aanwezig op werkplek) stond Edge-sync gepauzeerd door verlopen aanmelding.

Uitgevoerde acties:
1. Op nieuwe laptop in Edge aangemeld met zakelijk account (j.vermeer@bedrijf.nl).
2. Op oude laptop via Ctrl+Shift+O favorieten geexporteerd naar OneDrive\Documenten\edge-favorieten.html.
3. Op nieuwe laptop het HTML-bestand geimporteerd en Edge-synchronisatie voor Favorieten ingeschakeld.
4. Met Ctrl+Shift+B de favorietenbalk zichtbaar gemaakt.

Resultaat:
- Alle 64 favorieten en mappen zijn hersteld en zichtbaar na herstart van Edge.
```

## Veelvoorkomende fouten

- **Te snel op `Synchronisatie opnieuw instellen` klikken**: hiermee wis je de opgeslagen synchronisatiegegevens in de cloud. Als de oude laptop al is gewist, ben je de cloudkopie kwijt.
- **Alleen de map `Default` controleren**: wanneer een gebruiker meerdere Edge-profielen had, staan de zakelijke favorieten vaak in `Profile 1` of `Profile 2` in plaats van `Default`.
- **De oude laptop te vroeg laten wissen**: controleer tijdens een laptopwissel altijd samen met de gebruiker of Edge-favorieten zichtbaar zijn op de nieuwe laptop voordat de oude laptop wordt ingenomen.
- **Vergeten dat de favorietenbalk verborgen is**: soms zijn de favorieten al gesynchroniseerd, maar staat de balk uit (`Ctrl+Shift+B`).

## Controle achteraf

- Sluit Microsoft Edge volledig af en open de browser opnieuw om te controleren of het zakelijke profiel automatisch wordt geladen.
- Controleer op `edge://settings/profiles/sync` of de synchronisatie actief blijft zonder waarschuwingen.
- Leg in het ticket vast welk profiel is gekoppeld, of favorieten via synchronisatie of HTML-import zijn hersteld en of de oude laptop vrijgegeven mag worden. Escaleer naar werkplekbeheer als synchronisatie door een onverwacht groepsbeleid of Intune-profiel wordt geblokkeerd.

---
id: sd-fin2-outlook-handtekening-roaming-cloud-beheer
title: Outlook-handtekening verdwenen of dubbel door Roaming Signatures oplossen
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los verdwenen, verouderde of dubbele e-mailhandtekeningen in Microsoft Outlook op wanneer Microsoft 365 Roaming Signatures actief is.
kind: troubleshooting
platform: Windows 11 / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Microsoft 365]
tags: [Outlook, handtekening, Roaming Signatures, cloudhandtekening, Exchange Online, e-mail, Outlook Web, klassieke Outlook, nieuwe Outlook, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-fin2-teams-vergadering-opname-transcript-niet-beschikbaar, sd-fin2-edge-profiel-synchronisatie-bladwijzers, teams-aanmeldproblemen]
status: unverified
errorcodes: []
---

## Doel

In Microsoft 365 worden Outlook-handtekeningen met *Roaming Signatures* opgeslagen in het Exchange Online-postvak van de gebruiker in plaats van uitsluitend lokaal op de pc. Hierdoor synchroniseren handtekeningen tussen apparaten, maar op de servicedesk leidt dit regelmatig tot meldingen over verdwenen lokale handtekeningen, dubbele handtekeningen onder verzonden berichten of handtekeningen die niet verschijnen bij een gedeelde mailbox. Dit artikel helpt je de oorzaak snel vast te stellen en netjes op te lossen.

> [!VERIFIEER]
> Sommige organisaties beheren e-mailhandtekeningen centraal via een server-side oplossing (zoals een Exchange-transportregel of een externe handtekeningdienst). Controleer eerst of gebruikers überhaupt zelf een handtekening in Outlook mogen instellen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Oude lokale handtekening is verdwenen na update of nieuwe laptop | Roaming Signatures is actief; cloudpostvak bevat nog geen handtekening of oude bestanden staan alleen lokaal | Controleer Outlook op het web en kijk of oude lokale bestanden nog in `%APPDATA%\Microsoft\Signatures` staan |
| Ontvanger ziet twee handtekeningen onder dezelfde e-mail | Zowel een Outlook-handtekening als een centrale server-side handtekening is actief | Stuur een testmail en schakel de lokale/cloudhandtekening in Outlook uit op `(geen)` |
| Handtekening verschijnt niet bij antwoorden vanuit een gedeelde mailbox | Cloudhandtekeningen zijn gekoppeld aan het primaire e-mailaccount, niet automatisch aan een gedeeld postvak | Kies de handtekening handmatig via `Invoegen > Handtekening` of controleer centraal beheer |
| Wijziging in handtekening wordt niet direct zichtbaar in klassieke Outlook | Verkeerd e-mailaccount geselecteerd in het handtekeningenvenster of synchronisatie loopt achter | Selecteer het juiste account bovenin het venster `Handtekeningen` en herstart Outlook |

## Stappenplan

1. **Bepaal welke Outlook-client wordt gebruikt**: vraag of de gebruiker werkt in de klassieke Outlook voor Windows, de nieuwe Outlook voor Windows of Outlook op het web (OWA).
2. **Controleer de cloudhandtekeningen in Outlook op het web**: open `outlook.office.com`, ga naar `Instellingen` (tandwiel) -> `Account` (of `E-mail`) -> `Handtekeningen`. Wat hier staat, is de bron voor Roaming Signatures in Exchange Online.
3. **Controleer de instellingen in klassieke Outlook**: ga naar `Bestand > Opties > E-mail > Handtekeningen`. Controleer rechtsboven onder `Standaardhandtekening kiezen` of het juiste `E-mailaccount` is geselecteerd en of zowel `Nieuwe berichten` als `Antwoorden/doorsturen` correct zijn ingesteld.
4. **Controleer op lokale back-upbestanden**: als een op maat gemaakte handtekening is verdwenen na activatie van Roaming Signatures, controleer dan of de oude lokale bestanden (`.htm`, `.rtf`, `.txt`) nog aanwezig zijn met onderstaand alleen-lezen PowerShell-commando.

```powershell safe
$sigPath = Join-Path $env:APPDATA "Microsoft\Signatures"
if (Test-Path $sigPath) {
    Get-ChildItem -Path $sigPath | Select-Object Name, Length, LastWriteTime
} else {
    Write-Output "Geen lokale map Signatures gevonden."
}
```

5. **Herstel de inhoud via de Outlook-interface**: open indien nodig het teruggevonden `.htm`-bestand in een browser, kopieer de opgemaakte tekst en plak deze in een nieuw aangemaakte handtekening in Outlook zodat deze netjes naar de cloud wordt gesynchroniseerd.
6. **Los dubbele handtekeningen op**: stuur een testmail naar een interne collega of naar de gebruiker zelf. Verschijnt de tweede handtekening pas na verzending (zichtbaar bij de ontvanger of in `Verzonden items`)? Dan voegt de mailserver automatisch een handtekening toe. Zet in dat geval in Outlook `Nieuwe berichten` en `Antwoorden/doorsturen` op `(geen)`.

## Voorbeeld

```text output
Ticketnummer  : M2612-0431
Aanmelder     : M. de Vries (HR)
Melding       : "Klanten ontvangen mijn e-mails opeens met twee handtekeningen onder elkaar."

Diagnose:
- Testmail gestuurd naar servicedesk-testadres.
- In het opstelvenster van Outlook stond al een handtekening ('M. de Vries - Zakelijk').
- Na verzending voegde de centrale huisstijl-handtekening (server-side) automatisch een tweede blok toe.

Uitgevoerde acties:
1. In Outlook (Bestand > Opties > E-mail > Handtekeningen) standaardhandtekening voor Nieuwe berichten en Antwoorden/doorsturen op '(geen)' gezet.
2. In Outlook op het web gecontroleerd dat deze wijziging via Roaming Signatures is overgenomen.
3. Nieuwe testmail verzonden en geverifieerd dat alleen de centrale huisstijl-handtekening zichtbaar is.
```

## Veelvoorkomende fouten

- **Handmatig `.htm`-bestanden in `%APPDATA%\Microsoft\Signatures` bewerken**: wanneer Roaming Signatures actief is, worden handmatige wijzigingen op schijf vaak overschreven vanuit Exchange Online. Maak wijzigingen altijd via de Outlook-interface.
- **Vergeten het juiste e-mailaccount te kiezen**: bij meerdere accounts in één Outlook-profiel past de medewerker soms de handtekening aan voor het verkeerde account.
- **Niet testen met een echte verzonden e-mail**: een server-side handtekening is pas zichtbaar nadat de mail via Exchange Online is verwerkt, niet tijdens het typen.
- **Verwachten dat een gedeelde mailbox automatisch een eigen standaardhandtekening krijgt**: dit gedrag wijkt af per Outlook-versie en vereist vaak handmatige selectie of een server-side oplossing.

## Controle achteraf

- Laat de gebruiker een nieuwe e-mail opstellen én een testmail verzenden om te controleren of precies één juiste handtekening met correcte afbeeldingen en contactgegevens verschijnt.
- Controleer kort in Outlook op het web of de instelling synchroon loopt.
- Leg in het ticket vast welke Outlook-versie is gebruikt en of er sprake is van centrale server-side handtekeningen. Escaleer naar de 2e lijn (Exchange-beheer) als de centrale handtekening verkeerde functietitels of telefoonnummers toont (vaak op basis van Microsoft Entra ID-gegevens).

---
id: sd-fin2-teams-vergadering-opname-transcript-niet-beschikbaar
title: Teams-vergaderopname of transcriptie niet beschikbaar of onvindbaar oplossen
category: servicedesk
subcategory: Microsoft Teams
description: Vind zoekgeraakte Microsoft Teams-vergaderopnames terug en los problemen op met ontbrekende opname- of transcriptieknoppen en toegangsrechten.
kind: troubleshooting
platform: Microsoft Teams / Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Teams, OneDrive, SharePoint]
tags: [Microsoft Teams, vergadering, opname, recording, transcriptie, OneDrive, SharePoint, rechten, vervaldatum, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [teams-aanmeldproblemen, onedrive-sync-servicedesk, sd-fin2-outlook-handtekening-roaming-cloud-beheer]
status: unverified
errorcodes: []
---

## Doel

Na een online overleg in Microsoft Teams krijgt de servicedesk regelmatig de vraag waar de gemaakte opname of transcriptie is gebleven, waarom collega's of externen de video niet mogen openen, of waarom de knop `Opname starten` tijdens de vergadering grijs is. Omdat Teams opnames opslaat in OneDrive of SharePoint afhankelijk van het type vergadering, los je de meeste meldingen snel op door systematisch eigenaar, opslaglocatie, prullenbak en rechten te controleren.

> [!VERIFIEER]
> Organisaties stellen via Teams-vergaderbeleid zelf in wie mag opnemen, of transcriptie is toegestaan en na hoeveel dagen opnames automatisch verlopen. Controleer de lokale beleidsafspraken voordat je rechten aanpast.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Knop `Opname starten` of `Transcriptie starten` ontbreekt of is grijs | Gebruiker heeft rol `Deelnemer` of `Gast`, of beleid blokkeert opnemen | Controleer rol in de vergadering (organisator/presentator) of escaleer beleidsaanvraag |
| Opname staat niet in OneDrive van de organisator | Een andere deelnemer heeft op `Opname starten` geklikt, of het was een kanaalvergadering | Achterhaal wie de opname startte (OneDrive > `Opnamen`) of controleer SharePoint-kanaalmap `Recordings` |
| Externe gast of later toegevoegde collega krijgt `Toegang geweigerd` | Opnames worden niet automatisch met externen of niet-genodigden gedeeld | Laat de eigenaar de opname via OneDrive/SharePoint gericht delen (alleen weergeven) |
| Oudere opname is plotseling verdwenen | Automatische vervaldatum van Teams-opnames is verstreken | Controleer de OneDrive- of SharePoint-prullenbak en herstel het bestand binnen de retentietermijn |
| Transcriptie is leeg of onleesbaar | Verkeerde gesproken taal ingesteld of transcriptie stond niet aan | Controleer het tabblad `Samenvatting` in Teams en stel bij de volgende vergadering de juiste taal in |

## Stappenplan

1. **Achterhaal de context van de vergadering**: stel drie korte intakevragen aan de gebruiker:
   - Was het een reguliere agendavergadering of een vergadering binnen een Teams-kanaal?
   - Wie heeft daadwerkelijk op `Opname starten` geklikt?
   - Hoe lang geleden heeft de vergadering plaatsgevonden?
2. **Controleer eerst de vergaderchat en `Samenvatting`**: open in Microsoft Teams de chat van de vergadering en kijk op het tabblad `Samenvatting` (of in de chatberichten) of de opname en transcriptie daar direct te openen zijn.
3. **Zoek op de juiste opslaglocatie**:
   - **Reguliere vergadering**: de video staat in de OneDrive van degene die de opname heeft gestart, in `Mijn bestanden > Opnamen` (of `Recordings`).
   - **Kanaalvergadering**: de video staat in het bijbehorende Teams-kanaal onder het tabblad `Bestanden > Recordings` (in de onderliggende SharePoint-site).
4. **Controleer de prullenbak bij verdwenen opnames**: open OneDrive of SharePoint in de browser, ga naar `Prullenbak` (links in het menu) en zoek op de naam of datum van de vergadering. Selecteer het `.mp4`-bestand en klik op `Herstellen`.
5. **Deel de opname op een veilige manier**: als een deelnemer geen toegang heeft, laat de eigenaar in OneDrive of SharePoint op de drie puntjes naast de video klikken -> `Delen` -> kies `Specifieke personen` met het recht `Kan weergeven` (geen bewerkrechten).
6. **Leg gegevens vast bij escalatie**: als de knop `Opname starten` voor een interne medewerker ontbreekt terwijl die wel presentator is, gebruik dan onderstaande checklist om het ticket volledig door te zetten naar de 2e lijn (Microsoft 365 / Teams-beheer).

```text safe
=== ESCALATIECHECKLIST TEAMS-OPNAME / TRANSCRIPTIE ===
Gebruiker (UPN)       : [gebruiker@bedrijf.nl]
Rol in vergadering    : [Organisator / Presentator / Deelnemer / Gast]
Type vergadering      : [Agendavergadering / Kanaalvergadering]
Datum en tijd         : [dd-mm-jjjj HH:MM]
Functie ontbreekt     : [Opname starten / Transcriptie starten / Beide]
Gecontroleerd         : [OneDrive Opnamen / SharePoint Recordings / Prullenbak]
Gewenste actie 2e lijn: [Controle Teams-vergaderbeleid / Licentie / Externe deelmogelijkheid]
```

## Voorbeeld

```text output
Ticketnummer  : M2612-0445
Aanmelder     : R. Bakker (Projectbureau)
Melding       : "De opname van onze projectvergadering van 3 weken geleden is weg."

Diagnose:
- Reguliere agendavergadering; collega K. Smit had de opname gestart.
- In OneDrive van K. Smit was de map 'Opnamen' leeg voor deze datum door de automatische vervaldatum van 14 dagen.
- Bestand 'Projectoverleg_Q4.mp4' aangetroffen in de OneDrive-prullenbak van K. Smit.

Uitgevoerde acties:
1. Samen met K. Smit de opname hersteld uit de OneDrive-prullenbak.
2. Bestand via OneDrive gedeeld met R. Bakker (alleen weergeven).
3. Gebruiker geadviseerd de vervaldatum van belangrijke opnames direct in Teams of OneDrive te verlengen.
```

## Veelvoorkomende fouten

- **Alleen zoeken in de OneDrive van de organisator**: de opname wordt altijd opgeslagen bij de persoon die op `Opname starten` klikte, niet per se bij de organisator van de uitnodiging.
- **Vergeten dat kanaalvergaderingen in SharePoint staan**: bij kanaalvergaderingen vind je de opname nooit in iemands persoonlijke OneDrive.
- **De hele map `Opnamen` delen in plaats van één bestand**: daarmee geef je de ontvanger per ongeluk toegang tot alle andere (mogelijk vertrouwelijke) vergaderopnames.
- **Direct een nieuw beleid aanvragen zonder de rol te checken**: vaak is de gebruiker simpelweg als `Deelnemer` of extern `Gastaccount` ingelogd.

## Controle achteraf

- Laat de melder de opname en eventuele transcriptie direct openen en kort afspelen om te bevestigen dat beeld, geluid en rechten kloppen.
- Informeer de gebruiker indien van toepassing over de automatische vervaldatum van opnames.
- Noteer in het ticket waar de opname stond (OneDrive of SharePoint), of deze uit de prullenbak is hersteld en wie toegang heeft gekregen.

---
id: sd-fin2-pdf-standaard-app-verandert-steeds-edge
title: Standaard-PDF-programma springt steeds terug naar Microsoft Edge verhelpen
category: servicedesk
subcategory: Windows 11 en werkplek
description: Stel de gewenste PDF-viewer blijvend in als standaard-app in Windows 11 en achterhaal waarom Windows PDF-bestanden steeds terugzet naar Microsoft Edge.
kind: troubleshooting
platform: Windows 11
difficulty: beginner
tech: [Windows 11, Microsoft Edge, Adobe Acrobat Reader]
tags: [PDF, standaard-app, Microsoft Edge, Adobe Acrobat, bestandsassociatie, Windows 11, Intune, GPO, werkplek, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-fin2-edge-profiel-synchronisatie-bladwijzers, sd-fin2-outlook-handtekening-roaming-cloud-beheer, onedrive-sync-servicedesk]
status: unverified
errorcodes: []
---

## Doel

Gebruikers willen PDF-bestanden vaak openen in Adobe Acrobat Reader, Adobe Acrobat Pro of een andere vaste PDF-viewer om formulieren in te vullen of digitaal te ondertekenen. Op Windows 11-werkplekken komt het regelmatig voor dat PDF-bestanden toch weer in Microsoft Edge openen na een wijziging, herstart of update. Met deze aanpak stel je de standaard-app op de juiste manier in en controleer je of een centraal werkplekbeleid de keuze terugzet.

> [!VERIFIEER]
> Sommige organisaties dwingen Microsoft Edge bewust af als standaard PDF-viewer via Group Policy of Microsoft Intune om beveiligingsrisico's te beperken. Controleer of Adobe Acrobat of een andere PDF-viewer binnen de organisatie is goedgekeurd.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| PDF opent één keer in Adobe, maar bij het volgende bestand weer in Edge | Via `Openen met` op `Eenmalig` geklikt in plaats van `Altijd` | Stel `.pdf` definitief in via `Instellingen > Apps > Standaard-apps` |
| Instelling blijft werken tot herstart, daarna staat Edge weer als standaard | Group Policy (GPO) of Intune-profiel overschrijft bestandsassociaties bij aanmelden | Test na heraanmelden en escaleer naar werkplekbeheer voor beleidscontrole |
| PDF-bijlage in browser opent nog steeds in Edge-tabblad | Edge-instelling voor het openen van gedownloade PDF's staat op intern weergeven | Schakel in Edge `PDF-bestanden altijd downloaden` in via `edge://settings/content/pdfDocuments` |
| Gewenste PDF-viewer staat niet in de lijst met standaard-apps | PDF-viewer is niet geïnstalleerd of beschadigd | Controleer of de app aanwezig is en start deze eenmalig op (of herstel via Bedrijfsportal/Software Center) |

## Stappenplan

1. **Controleer of de gewenste PDF-app goed werkt**: start Adobe Acrobat (Reader/Pro) of de gewenste PDF-viewer eenmalig handmatig op en controleer of eventuele eerste-keer-meldingen of licentiemeldingen zijn afgerond.
2. **Stel de standaard-app in via Windows 11 Instellingen**:
   - Open `Instellingen` (`Win+I`) -> `Apps` -> `Standaard-apps`.
   - Typ `.pdf` in het zoekveld `Een standaard instellen voor een bestandstype of koppelingstype`.
   - Klik op het resultaat onder `.pdf` (momenteel `Microsoft Edge`).
   - Kies de gewenste PDF-app (bijvoorbeeld `Adobe Acrobat`) en klik op `Standaard instellen`.
3. **Alternatief via Verkenner**: klik met rechts op een `.pdf`-bestand -> `Eigenschappen` -> klik bij `Openen met:` op `Wijzigen...` -> selecteer de gewenste PDF-app -> klik op `Standaard instellen` en daarna op `OK`.
4. **Controleer de huidige bestandskoppeling**: voer in de opdrachtprompt onderstaande alleen-lezen commando's uit om te zien wat Windows registreert voor `.pdf` en of er actief domeinbeleid op de werkplek van toepassing is.

```cmd safe
assoc .pdf
gpresult /r /scope:computer
```

5. **Stel indien gewenst het gedrag voor downloads in Edge in**: als de gebruiker PDF-bestanden vanuit websites ook direct in de externe PDF-viewer wil openen, ga in Microsoft Edge naar `edge://settings/content/pdfDocuments` en schakel `PDF-bestanden altijd downloaden` in.
6. **Test de blijvendheid**: laat de gebruiker zich afmelden en opnieuw aanmelden. Springt `.pdf` direct terug naar Microsoft Edge? Pas dan geen ongedocumenteerde registerwijzigingen toe, maar escaleer naar de 2e lijn (werkplekbeheer) om het GPO- of Intune-associatiebeleid te controleren.

## Voorbeeld

```text output
Ticketnummer  : M2612-0452
Aanmelder     : L. Janssen (Administratie)
Melding       : "Elke keer als ik een factuur-PDF open gaat die in Edge open in plaats van Adobe Acrobat."

Diagnose:
- Adobe Acrobat Reader was aanwezig op de werkplek en werkte naar behoren.
- Gebruiker koos eerder steeds via rechtermuisknop 'Openen met > Adobe' zonder op 'Altijd' te klikken.
- Geen GPO-overschrijving op bestandsassociaties aangetroffen na heraanmelden.

Uitgevoerde acties:
1. Via Instellingen > Apps > Standaard-apps het bestandstype .pdf gekoppeld aan Adobe Acrobat Reader.
2. Op verzoek van gebruiker in Edge via edge://settings/content/pdfDocuments de optie 'PDF-bestanden altijd downloaden' ingeschakeld.
3. Gebruiker laten af- en aanmelden en een PDF-bijlage uit Outlook en Verkenner geopend.

Resultaat:
- PDF-bestanden openen blijvend in Adobe Acrobat Reader.
```

## Veelvoorkomende fouten

- **Proberen Microsoft Edge te verwijderen**: Edge is een kernonderdeel van Windows 11 en mag op beheerde werkplekken niet worden verwijderd.
- **Alleen één PDF openen via `Openen met`**: zonder `Altijd` of `Standaard instellen` blijft Microsoft Edge de standaard-app.
- **Niet testen na heraanmelden**: wanneer een GPO of Intune-profiel de standaard-apps afdwingt, lijkt het probleem tijdens het telefoongesprek opgelost maar keert het de volgende ochtend direct terug.
- **Vergeten dat Outlook en browsers eigen voorvertoningen hebben**: controleer altijd of de gebruiker bedoelt dat een bestand vanuit Verkenner, Outlook of vanuit een website in Edge opent.

## Controle achteraf

- Open samen met de gebruiker zowel een lokaal PDF-bestand uit Verkenner als een PDF-bijlage uit Outlook om te bevestigen dat de gewenste PDF-viewer start.
- Controleer na één keer af- en aanmelden of de instelling behouden blijft.
- Noteer in het ticket welke PDF-app als standaard is ingesteld en voeg bij terugspringen naar Edge de computernaam en het resultaat van `gpresult /r` toe voor de 2e lijn.

---
id: sd-fin2-toegangspas-badge-printer-follow-me-koppelen
title: Medewerkerspas opnieuw koppelen aan Follow-Me Print (Secure Print) op MFP
category: servicedesk
subcategory: Hardware en randapparatuur
description: Koppel een nieuwe of vervangende medewerkerspas veilig aan het gebruikersaccount voor Follow-Me Print (Secure Print) op een multifunctional en schakel een verloren pas uit.
kind: procedure
platform: Windows 11 / Multifunctional (MFP)
difficulty: beginner
tech: [Follow-Me Print, Multifunctional, RFID-pas]
tags: [Follow-Me Print, Secure Print, medewerkerspas, toegangspas, badge, MFP, printer, RFID, pincode, servicedesk]
wp: [B1-K1-W1, B1-K1-W3]
related: [sd-fin-printer-offline-status-herstellen, sd-fin2-pdf-standaard-app-verandert-steeds-edge, sd-fin2-edge-profiel-synchronisatie-bladwijzers]
status: unverified
errorcodes: []
---

## Doel

Bij Follow-Me Print (ook wel Secure Print of Pull Printing genoemd) halen medewerkers hun afdrukopdrachten op door hun toegangspas of badge bij een willekeurige multifunctional (MFP) te scannen. Wanneer een medewerker een nieuwe pas krijgt na verlies, beschadiging of indiensttreding, herkent de printer het nieuwe pasnummer nog niet. Met deze procedure begeleid je de gebruiker bij het opnieuw koppelen van de pas en zorg je dat een eventuele verloren pas netjes wordt ontkoppeld.

> [!VERIFIEER]
> Schermteksten, zelfregistratie-opties en het type inloggegevens (Windows-wachtwoord of aparte printpincode) verschillen per printplatform (zoals PaperCut, uniFLOW of Equitrac). Controleer de lokale werkinstructie voor jouw printomgeving.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| MFP toont `Onbekende kaart` of `Pas niet geregistreerd` | Nieuwe pas heeft een ander kaartnummer (UID) dan gekoppeld in het printsysteem | Voer zelfregistratie op de MFP uit of koppel het kaartnummer in de printportal |
| MFP reageert helemaal niet op de pas (geen geluid of schermreactie) | Defecte pas, verkeerde kaartlezerzone of kapotte paslezer op deze specifieke MFP | Test de pas direct op een tweede MFP om een defecte paslezer uit te sluiten |
| Aanmelden met pas lukt, maar de wachtrij op de MFP is leeg | Geprint naar verkeerde wachtrij, opdracht verlopen of ander account gebruikt | Controleer op de laptop of de Follow-Me-wachtrij is gekozen en stuur een testpagina |
| Gebruiker kan niet inloggen bij zelfregistratie | Verkeerde gebruikersnaamnotatie of printpincode vergeten | Controleer of aanmelden met gebruikersnaam (zonder domein/e-mail) of pincode vereist is |

## Stappenplan

1. **Sluit een defecte kaartlezer uit**: laat de medewerker de pas eerst scannen op een tweede multifunctional op de verdieping. Reageert geen enkele printer (geen piepje of melding)? Dan is de pas mogelijk fysiek defect of niet geactiveerd door facilitair beheer.
2. **Koppel de pas via zelfregistratie op de MFP**:
   - Houd de nieuwe medewerkerspas tegen de kaartlezer van de MFP tot je een piepje hoort.
   - Wanneer het scherm aangeeft dat de kaart onbekend is, kies de optie om de kaart te koppelen of te registreren.
   - Laat de gebruiker eenmalig inloggen op het scherm van de MFP met het zakelijke account (gebruikersnaam en wachtwoord, of de eenmalige printpincode volgens lokaal beleid).
   - Bevestig de koppeling, log uit op het scherm en scan de pas opnieuw om te verifiëren dat het hoofdmenu direct opent.
3. **Bied direct een tijdelijke uitwijk aan**: kan de medewerker de pas nu niet koppelen (bijvoorbeeld omdat de pas defect of vergeten is)? Wijs op de handmatige inlogoptie op het scherm van de MFP (gebruikersnaam/wachtwoord of pincode) zodat dringende documenten direct geprint kunnen worden.
4. **Ontkoppel een verloren of gestolen pas**: controleer als servicedeskmedewerker in de beheerportal van het printsysteem (indien je die rechten hebt) of het oude pasnummer nog aan het gebruikersaccount staat gekoppeld en verwijder dit oude nummer direct om misbruik te voorkomen.
5. **Zet zo nodig compleet door naar 2e lijn of facilitair beheer**: als zelfregistratie is uitgeschakeld of de pas helemaal niet uitleest, gebruik dan onderstaand overdrachtssjabloon.

```text safe
=== REGISTRATIE / ESCALATIE FOLLOW-ME PRINT PAS ===
Medewerker (naam / UPN): [Voornaam Achternaam / gebruiker@bedrijf.nl]
Reden aanvraag         : [Nieuwe medewerker / Vervangende pas / Verloren pas]
Oude pas ontkoppelen   : [Ja / Nee / Reeds uitgevoerd]
Getest op 2e MFP       : [Ja, melding: Onbekende kaart / Nee, geen reactie]
MFP-locatie / asset-ID : [Verdieping / Printernummer]
Tijdelijke uitwijk     : [Gebruiker kan voorlopig handmatig inloggen met pincode]
```

## Voorbeeld

```text output
Ticketnummer  : M2612-0460
Aanmelder     : S. Hendriks (Klantcontact)
Melding       : "Ik heb een nieuwe toegangspas gekregen bij de receptie, maar de printer kent mijn pas niet."

Diagnose:
- Pas getest op MFP-2A en MFP-2B; beide tonen 'Onbekende kaart' (kaartlezer en pas werken dus fysiek).
- Oude pas stond nog geregistreerd in het printsysteem na verlies.

Uitgevoerde acties:
1. Oude pasnummer van S. Hendriks verwijderd in de printbeheerportal.
2. Gebruiker begeleid bij zelfregistratie op MFP-2A: pas gescand en eenmalig ingelogd met zakelijk account.
3. Gebruiker uitgelogd en opnieuw laten scannen; hoofdmenu van Follow-Me Print opende direct.
4. Testpagina vanaf Windows-laptop naar Follow-Me-wachtrij verstuurd en succesvol vrijgegeven met de nieuwe pas.
```

## Veelvoorkomende fouten

- **De oude verloren pas niet ontkoppelen**: wanneer een oude pas actief blijft, kan een vinder mogelijk afdrukopdrachten vrijgeven of scannen onder naam van de medewerker.
- **Direct printerdrivers herinstalleren op de laptop**: wanneer de MFP `Onbekende kaart` meldt, ligt het probleem in de paskoppeling op het printsysteem, niet in de Windows-printerdriver.
- **Niet testen op een tweede MFP**: een losgeraakte of vastgelopen USB-kaartlezer op één printer lijkt sterk op een kapotte pas.
- **Wachtwoord van de gebruiker zelf opvragen**: laat de medewerker altijd zelf het wachtwoord of de pincode intoetsen op het scherm van de MFP.

## Controle achteraf

- Laat de medewerker uitloggen op de MFP, de nieuwe pas opnieuw scannen en een testafdruk vanuit de Follow-Me-wachtrij vrijgeven.
- Bevestig dat een eventuele oude pas is ontkoppeld in het printsysteem.
- Leg in het ticket vast op welke MFP de koppeling is getest, of de oude pas is verwijderd en of het printen en scannen weer werkt.
