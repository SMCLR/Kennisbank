---
id: sd-fin-m365-copilot-knop-ontbreekt-office
title: Microsoft 365 Copilot-knop ontbreekt in Word, Excel of Teams
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los het probleem op waarbij de Microsoft 365 Copilot-knop niet zichtbaar is in Word, Excel, PowerPoint of Teams door licentie, updatekanaal en accountkoppeling te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft 365 Copilot, Microsoft 365 Apps, Microsoft Teams, Microsoft Entra ID]
tags: [Copilot, Microsoft 365, Word, Excel, Teams, licentie, updatekanaal, Current Channel, lint, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [m365-licenties-toewijzen, sd-fin-office-taal-interface-wijzigen, sd-fin-m365-account-aanmelden-verkeerde-tenant]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker een nieuwe Microsoft 365 Copilot-licentie heeft ontvangen, maar de Copilot-knop ontbreekt in het lint van Word, Excel, PowerPoint of Microsoft Teams, blokkeert dat het directe gebruik van de toegewezen licentie. Met dit artikel controleer je gestructureerd of de licentie actief is, of Microsoft 365 Apps op een ondersteund updatekanaal draait en of de lokale licentiestatus en privacy-instellingen correct zijn bijgewerkt.

> [!VERIFIEER]
> Organisaties kunnen Copilot-functies beperken via Microsoft 365 Cloud Policy, Intune of groepsbeleid. Controleer bij twijfel of het account binnen de pilot- of productie-uitrol valt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Copilot ontbreekt in alle Office-apps, maar licentie is net toegewezen | Licentieverwerking loopt nog (kan tot 24 uur duren) of lokale licentiecache is verouderd | Klik in Word op `Bestand > Account > Licentie bijwerken` en herstart alle Office-apps |
| Copilot werkt wel in de webversie (`office.com`), maar niet in desktop-Word of Excel | Office draait op `Semi-Annual Enterprise Channel` in plaats van `Current Channel` of `Monthly Enterprise Channel` | Controleer het updatekanaal via `Bestand > Account` of PowerShell en schakel indien nodig over |
| Copilot-knop is grijs in Excel of Word | Bestand staat lokaal opgeslagen of `Automatisch opslaan` staat uit (vereist voor Copilot in Excel) | Sla het bestand op in OneDrive of SharePoint en zet `Automatisch opslaan` aan |
| Copilot ontbreekt na aanmelding met meerdere accounts | Gebruiker is in Office aangemeld met een ander (privé- of gast)account zonder Copilot-licentie | Controleer het actieve account rechtsboven in Office en meld overbodige accounts af |
| Copilot ontbreekt terwijl licentie en kanaal kloppen | Verbonden ervaringen (`Connected experiences`) zijn uitgeschakeld in Office-privacyinstellingen | Controleer `Bestand > Account > Accountprivacy > Instellingen beheren` |

## Stappenplan

1. Controleer in het Microsoft 365-beheercentrum (`Gebruikers > Actieve gebruikers > Licenties en apps`) of de gebruiker zowel een geldige basislicentie (zoals Microsoft 365 E3/E5 of Business Standard/Premium) als `Microsoft 365 Copilot` heeft toegewezen gekregen.
2. Laat de gebruiker eerst testen in de webversie via `https://www.office.com` of `https://teams.microsoft.com`. Werkt Copilot daar wel, dan ligt de oorzaak vrijwel zeker op de lokale werkplek.
3. Controleer lokaal de Office-versie en het updatekanaal met PowerShell (lezen van de Click-to-Run-configuratie):

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration" |
    Select-Object VersionToReport, CDNBaseUrl, AudienceId, UpdateChannel
```

4. Open Word en ga naar `Bestand > Account`:
   - Controleer of onder `Gebruikersgegevens` het juiste zakelijke account staat.
   - Klik op `Licentie bijwerken` en meld zo nodig opnieuw aan met MFA.
   - Klik op `Bijwerkopties > Nu bijwerken` om de nieuwste Office-updates te installeren.
5. Ga naar `Bestand > Account > Accountprivacy > Instellingen beheren` en controleer of `Optionele verbonden ervaringen` en `Ervaringen die uw inhoud analyseren` zijn ingeschakeld (indien toegestaan door organisatiebeleid).
6. Sluit alle Office-applicaties volledig af (inclusief Outlook en Teams via het systeemvak) en start Word of Excel opnieuw op.
7. Controleer bij Excel specifiek of het bestand is opgeslagen in OneDrive of SharePoint en of `Automatisch opslaan` linksboven op `Aan` staat.

## Voorbeeld

```text output
Ticketnummer     : M2612-0318
Melder           : L. Vermeer (Sales)
Probleem         : Copilot-knop ontbreekt in desktop-Word en Excel; licentie gisteren toegewezen.

Diagnose:
- Webversie Word (office.com): Copilot-knop zichtbaar en werkend.
- Lokale check HKLM\...\ClickToRun\Configuration:
  VersionToReport : 16.0.17328.20612
  UpdateChannel   : http://officecdn.microsoft.com/pr/7ffbc6bf-bc32-4f92-8982-f9dd17fd3114 (Semi-Annual Enterprise Channel)
- Licentie in M365 Admin Center: Microsoft 365 E3 + Microsoft 365 Copilot actief.

Oplossing:
- Ticket geescaleerd naar Werkplekbeheer (2e lijn) om toestel over te zetten naar Monthly Enterprise Channel via Intune-beleid.
- Tijdelijke workaround gedeeld: gebruik Copilot via Word en Excel voor het web tot de beleidsupdate is doorgevoerd.
```

## Veelvoorkomende fouten

- Direct Microsoft 365 Apps opnieuw installeren terwijl alleen `Licentie bijwerken` of een kanaalwissel nodig is.
- Vergeten dat Copilot in Excel alleen werkt op bestanden die in OneDrive of SharePoint staan met `Automatisch opslaan` ingeschakeld.
- Niet testen in de webversie van Word of Teams, waardoor onduidelijk blijft of het een licentieprobleem of een lokaal Office-probleem is.
- Over het hoofd zien dat een net toegewezen Copilot-licentie tot 24 uur kan duren voordat deze in alle desktopclients zichtbaar wordt.

## Controle achteraf

Controleer samen met de gebruiker of het Copilot-pictogram zichtbaar en klikbaar is in het lint van Word, Excel en in de chat/vergaderbalk van Teams. Test een korte prompt om te bevestigen dat de service reageert. Leg in het ticket vast welk updatekanaal actief is, of een licentieverversing voldoende was of dat Werkplekbeheer het updatekanaal via Intune moet aanpassen.

---
id: sd-fin-outlook-gedeelde-mailbox-verzenden-als
title: Foutmelding 'U bent niet gemachtigd om namens deze afzender te verzenden' bij gedeelde mailbox
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Verhelp de verzendfout bij een gedeelde mailbox in Outlook door Verzenden als- en Verzenden namens-rechten, cache en het Van-adres correct te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Microsoft 365]
tags: [Outlook, gedeelde mailbox, Send As, Send on Behalf, verzenden als, Exchange Online, Van-veld, autocomplete, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [outlook-gedeelde-mailbox-diagnose, email-outlook-problemen-diagnosepad, sd-fin-outlook-mobile-agenda-kleuren-sync]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker kan e-mails in een gedeelde mailbox lezen en verplaatsen, maar krijgt bij het versturen de melding `U bent niet gemachtigd om namens deze afzender te verzenden` (of een non-delivery report met `0x80070005` / `550 5.7.60`). Dit artikel helpt je om snel het verschil tussen `Volledige toegang`, `Verzenden als` en `Verzenden namens` te controleren en veelvoorkomende Outlook-cacheproblemen op te lossen.

> [!VERIFIEER]
> Wijzigingen in Exchange Online-machtigingen (`Send As` en `Send on Behalf`) kunnen tot 60 minuten (soms tot 2 uur) duren voordat ze volledig zijn doorgevoerd in Outlook voor Windows.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gebruiker kan wel mail lezen, maar niets versturen vanaf het gedeelde adres | Alleen `Volledige toegang` (`Full Access`) is toegekend, geen `Verzenden als` (`Send As`) | Controleer en voeg `Verzenden als` toe in Exchange Admin Center na goedkeuring |
| Werkt wel in Outlook op het web (OWA), maar niet in klassieke Outlook-desktop | Verouderde autocomplete-vermelding in het `Van`-veld of verouderd Offline Address Book (OAB) | Verwijder het adres uit de `Van`-lijst met het kruisje en kies het opnieuw uit de GAL |
| Rechten zijn minder dan 30 minuten geleden toegekend | Replicatievertraging in Exchange Online | Test eerst in OWA en vraag gebruiker na 60 minuten opnieuw te testen in Outlook |
| Mail komt terug met `Verzenden namens` niet toegestaan terwijl `Verzenden als` is ingesteld | Zowel `Verzenden als` als `Verzenden namens` staan tegelijk aan of gebruiker kiest foutief adresobject | Verwijder dubbele/conflicterende delegatierechten en kies het juiste adres uit de Algemene Adreslijst |
| Gebruiker is lid van een beveiligingsgroep die rechten heeft op de mailbox | Groep is geen mail-enabled security group of gebruikerssessie heeft nieuw token nog niet opgehaald | Controleer het groeptype in Exchange Online en herstart Outlook na synchronisatie |

## Stappenplan

1. Vraag de gebruiker om eerst een testmail te versturen vanuit **Outlook op het web** (`https://outlook.office.com`) met het gedeelde e-mailadres in het `Van`-veld.
2. Controleer in het Exchange Admin Center (`Ontvangers > Postvakken > [gedeelde mailbox] > Delegatie`) of de gebruiker onder `Verzenden als` (`Send As`) staat vermeld.
3. Indien je toegang hebt tot Exchange Online PowerShell, controleer de huidige rechten veilig met:

```powershell safe
Get-RecipientPermission -Identity "info@contoso.nl" | Select-Object Trustee, AccessRights
Get-Mailbox -Identity "info@contoso.nl" | Select-Object DisplayName, GrantSendOnBehalfTo
```

4. Ontbreekt het recht `SendAs`, controleer dan of er een goedgekeurde aanvraag van de mailboxeigenaar aanwezig is en wijs `Verzenden als` toe (en voorkom dat `SendAs` en `SendOnBehalf` onnodig door elkaar worden gebruikt).
5. Laat de gebruiker in klassieke Outlook het `Van`-veld verversen:
   - Open een nieuw e-mailbericht en ga naar `Opties > Van` als het `Van`-veld niet zichtbaar is.
   - Klik op `Van`, beweeg over het opgeslagen gedeelde e-mailadres en klik op het kruisje (`X`) om de gecachete vermelding te wissen.
   - Klik op `Ander e-mailadres... > Van...` en selecteer de gedeelde mailbox direct uit de **Algemene adreslijst (GAL)**.
6. Forceer indien nodig het bijwerken van het Offline Adresboek in klassieke Outlook via `Verzenden/ontvangen > Groepen voor verzenden/ontvangen > Adresboek downloaden`.

## Voorbeeld

```text output
Ticketnummer     : M2612-0325
Melder           : P. de Vries (Klantenservice)
Probleem         : Krijgt melding "U bent niet gemachtigd om namens deze afzender te verzenden" bij versturen vanaf service@contoso.nl.

Diagnose:
- Get-RecipientPermission -Identity "service@contoso.nl": p.devries heeft SendAs-recht sinds 2 dagen.
- Test in Outlook op het web (OWA): verzenden vanaf service@contoso.nl lukt direct.
- In klassieke Outlook stond het oude gecachete X500-adres nog in de Van-keuzelijst.

Oplossing:
- Gecachete vermelding in Van-veld verwijderd met het kruisje.
- Adres opnieuw geselecteerd uit de Algemene adreslijst (GAL) en adresboek bijgewerkt.
- Testmail verzonden vanuit klassieke Outlook: succesvol afgeleverd.
```

## Veelvoorkomende fouten

- Aannemen dat `Volledige toegang` (`Full Access`) automatisch recht geeft om namens de mailbox te versturen.
- Het gedeelde e-mailadres handmatig intypen in het `Van`-veld in plaats van het opnieuw te selecteren uit de Algemene adreslijst.
- Direct een nieuw Outlook-profiel aanmaken zonder eerst in Outlook op het web te testen of de rechten op serverniveau kloppen.
- Zowel `Verzenden als` als `Verzenden namens` toekennen aan dezelfde gebruiker, wat verwarrend gedrag geeft in Outlook-clients.

## Controle achteraf

Laat de gebruiker een testbericht versturen naar het eigen e-mailadres vanaf de gedeelde mailbox en controleer of het bericht aankomt zonder foutmelding en met de juiste afzender. Noteer in het ticket of het probleem is opgelost door het verversen van de `Van`-cache of door het toekennen van `Send As`-rechten (inclusief goedkeurder).

---
id: sd-fin-teams-kanaal-verwijderd-herstellen
title: Per ongeluk verwijderd Teams-kanaal of Team herstellen binnen 30 dagen
category: servicedesk
subcategory: Microsoft Teams
description: Herstel een per ongeluk verwijderd standaard-, privé- of gedeeld kanaal of een volledig Microsoft Team binnen de standaard bewaartermijn van 30 dagen.
kind: procedure
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft 365 Groepen, SharePoint Online, Exchange Online]
tags: [Teams, kanaal herstellen, team herstellen, soft delete, 30 dagen, prullenbak, Microsoft 365-groep, SharePoint, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-sharepoint-prullenbak-tweede-fase-herstel, sd-fin-onedrive-prullenbak-herstel-30-dagen, teams-aanmeldproblemen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers of teameigenaren verwijderen soms per ongeluk een volledig Teams-kanaal of een heel Team inclusief de bijbehorende bestanden en gesprekken. Binnen de standaard herstelperiode van 30 dagen (soft-delete) kun je zowel losse kanalen als complete Teams herstellen zonder dat gegevens verloren gaan. Dit artikel beschrijft de juiste herstelroute per situatie.

> [!VERIFIEER]
> Na 30 dagen worden verwijderde Microsoft 365-groepen en Teams-kanalen definitief verwijderd, tenzij er een Microsoft Purview-retentiebeleid actief is. Controleer altijd de exacte verwijderdatum.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Eén kanaal is verdwenen uit een bestaand Team | Teameigenaar (of gemachtigd lid) heeft het kanaal verwijderd | Herstel het kanaal via `Team beheren > Kanalen > Verwijderd` |
| Het hele Team is verdwenen voor alle leden | Een teameigenaar heeft het volledige Team (de Microsoft 365-groep) verwijderd | Herstel de verwijderde groep in Microsoft 365 Admin Center of Exchange Online |
| Kanaal is hersteld, maar bestanden lijken nog te ontbreken | SharePoint-mapkoppeling synchroniseert nog of losse bestanden staan in de SharePoint-prullenbak | Wacht 15 minuten en controleer de gekoppelde SharePoint-site en prullenbak |
| Privékanaal of gedeeld kanaal is verwijderd | Privé- en gedeelde kanalen hebben een eigen onderliggende SharePoint-site | Herstel het kanaal binnen 30 dagen via `Team beheren > Kanalen > Verwijderd` zodat de site meekomt |
| Verwijdering is meer dan 30 dagen geleden | Soft-delete periode is verstreken | Escaleer naar 2e/3e lijn voor controle op retentiebeleid of externe M365-back-up |

## Stappenplan

### Situatie A: Een verwijderd kanaal herstellen (teameigenaar of Teams-beheerder)

1. Open Microsoft Teams en ga naar het betreffende Team.
2. Klik op de drie puntjes (`...`) naast de naam van het Team en kies `Team beheren`.
3. Open het tabblad `Kanalen` en vouw de sectie `Verwijderd` open.
4. Klik achter het gewenste kanaal op `Herstellen` en bevestig de actie.
5. Controleer na enkele minuten of zowel de berichten (Posts) als het tabblad `Bestanden` weer zichtbaar zijn.

### Situatie B: Een volledig verwijderd Team herstellen (beheerder)

1. Open het Microsoft 365-beheercentrum (`https://admin.microsoft.com`).
2. Ga naar `Teams en groepen > Verwijderde groepen`.
3. Zoek de naam van het verwijderde Team op, selecteer de groep en klik op `Groep herstellen`.
4. Wil je als 2e-lijns beheerder de soft-delete status en vervaldatum controleren via Exchange Online PowerShell, gebruik dan:

```powershell safe
Get-UnifiedGroup -IncludeSoftDeletedGroups |
    Where-Object { $_.WhenSoftDeleted -ne $null } |
    Select-Object DisplayName, WhenSoftDeleted, ExternalDirectoryObjectId
```

5. Informeer de gebruiker dat het tot 24 uur kan duren voordat het herstelde Team inclusief alle kanalen, leden en SharePoint-bestanden weer volledig zichtbaar is in alle Teams-clients (in de praktijk vaak binnen 1 tot 2 uur).

## Voorbeeld

```text output
Ticketnummer     : M2612-0331
Melder           : R. Jansen (Projectleider)
Probleem         : Kanaal "Leveranciers-2026" in Team "Inkoop" is vanochtend per ongeluk verwijderd.

Diagnose:
- Team "Inkoop" bestaat nog; alleen het standaardkanaal is verwijderd (minder dan 30 dagen geleden).
- Melder heeft rol Teameigenaar.

Oplossing:
- Samen met melder via Team beheren > Kanalen > Verwijderd op "Herstellen" geklikt naast "Leveranciers-2026".
- Na 5 minuten waren zowel kanaalberichten als de map in het tabblad Bestanden weer volledig toegankelijk.
- Melder geadviseerd om kanaalverwijderrechten voor leden te beperken onder Team beheren > Instellingen > Machtigingen voor leden.
```

## Veelvoorkomende fouten

- Direct een nieuw kanaal aanmaken met exact dezelfde naam voordat het verwijderde kanaal is hersteld, wat naamconflicten veroorzaakt met de bestaande SharePoint-map.
- Vergeten dat een gebruiker met de rol `Lid` het tabblad `Verwijderd` mogelijk niet kan herstellen en dat een `Eigenaar` of Teams-beheerder nodig is.
- In paniek direct een back-upherstel aanvragen terwijl de ingebouwde 30-dagen soft-delete herstelfunctie het kanaal binnen minuten volledig terugzet.
- Niet controleren of het om een privékanaal ging: een privékanaal heeft een eigen SharePoint-site die alleen intact blijft als je het kanaal binnen 30 dagen herstelt.

## Escalatie en afronding

Bevestig samen met de aanmelder dat berichten, tabbladen en documenten weer bereikbaar zijn. Is de termijn van 30 dagen verstreken of ontbreken er na herstel alsnog bestanden, escaleer het ticket dan direct naar de 2e lijn (M365-beheer) met vermelding van de Teamnaam, kanaalnaam, geschatte verwijderdatum en eventuele melding over retentie of back-up.

---
id: sd-fin-onedrive-prullenbak-herstel-30-dagen
title: Verwijderde bestanden terugvinden in OneDrive-prullenbak en tweede-faseprullenbak
category: servicedesk
subcategory: OneDrive en SharePoint
description: Vind en herstel per ongeluk verwijderde bestanden in OneDrive voor Werk of School via de eerste- en tweede-faseprullenbak of OneDrive herstellen.
kind: procedure
platform: Microsoft 365
difficulty: beginner
tech: [OneDrive, SharePoint Online, Microsoft 365]
tags: [OneDrive, prullenbak, tweede-faseprullenbak, bestanden herstellen, verwijderd, versiegeschiedenis, 93 dagen, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [onedrive-sync-servicedesk, servicedesk-sharepoint-prullenbak-tweede-fase-herstel, sd-fin-teams-kanaal-verwijderd-herstellen]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker bestanden kwijtraakt uit OneDrive voor Werk of School (bijvoorbeeld door per ongeluk verwijderen, een verkeerde synchronisatieactie of het legen van de lokale Windows-prullenbak), staan deze bestanden meestal nog veilig in de cloudprullenbak. Dit artikel begeleidt je door de eerste-faseprullenbak, de tweede-faseprullenbak en de functie `Uw OneDrive herstellen` (voor grootschalige verwijdering binnen 30 dagen).

> [!VERIFIEER]
> In OneDrive voor Werk of School blijven verwijderde bestanden standaard tot **93 dagen** bewaard (verdeeld over eerste en tweede fase), tenzij de tenantbeheerder een kortere retentie heeft ingesteld of de opslaglimiet van de prullenbak is bereikt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Bestand weg op pc én niet meer in Windows-prullenbak | Bestand is verwijderd uit een gesynchroniseerde OneDrive-map of prullenbak is lokaal geleegd | Open OneDrive in de browser en controleer de online `Prullenbak` |
| Online `Prullenbak` is leeg, maar bestand is korter dan 93 dagen geleden verwijderd | Gebruiker heeft de eerste-faseprullenbak geleegd; bestand staat in de tweede fase | Scroll onderaan de online `Prullenbak` naar `Prullenbak voor de tweede fase` |
| Honderden bestanden tegelijk verwijderd of overschreven (bijv. sync-fout of ransomware) | Massale bestandsactie in de afgelopen 30 dagen | Gebruik `Instellingen > OneDrive herstellen` om terug te draaien naar een eerder tijdstip |
| Bestand staat wel op de juiste plek, maar inhoud is overschreven | Onbedoelde bewerking opgeslagen met `Automatisch opslaan` | Klik rechts op het bestand in OneDrive Web en kies `Versiegeschiedenis` |
| Bestand stond in een gedeelde SharePoint-map (snelkoppeling in OneDrive) | Het bestand hoort bij een SharePoint-site, niet bij de persoonlijke OneDrive | Controleer de prullenbak van de betreffende SharePoint-site |

## Stappenplan

1. Laat de gebruiker inloggen op `https://www.office.com` en via het app-startprogramma (negen puntjes linksboven) **OneDrive** openen.
2. Klik in het linkermenu op `Prullenbak`.
3. Sorteer op `Datum verwijderd` of gebruik de zoekbalk om het gewenste bestand of de map terug te vinden.
4. Selecteer de bestanden en klik bovenaan op `Herstellen`. De bestanden keren terug naar hun oorspronkelijke map.
5. Staat het bestand niet in de eerste prullenbak, scroll dan helemaal naar beneden en klik op `Prullenbak voor de tweede fase`. Selecteer de bestanden daar en klik op `Herstellen`.
6. Zijn er zeer veel bestanden tegelijk verwijderd (binnen de laatste 30 dagen), gebruik dan het volledige herstelpunt:
   - Klik rechtsboven op het tandwiel (`Instellingen`) > `Opties` (of `OneDrive-instellingen`).
   - Kies links voor `Uw OneDrive herstellen`.
   - Selecteer een datum vóór het incident (bijvoorbeeld `Gisteren` of `Aangepaste datum en tijd`), bekijk de activiteitenlijst en klik op `Herstellen`.
7. Leg voor de triage en overdracht deze controlepunten vast in het ticket:

```text safe
=== CONTROLELIJST ONEDRIVE BESTANDSHERSTEL ===
1. Oorspronkelijke locatie : Persoonlijke OneDrive / Gedeelde SharePoint-snelkoppeling
2. Geschatte verwijderdatum: [dd-mm-jjjj]
3. Gecontroleerd           : [ ] Windows Prullenbak
                             [ ] OneDrive Web - Prullenbak (1e fase)
                             [ ] OneDrive Web - Prullenbak voor de tweede fase
                             [ ] Versiegeschiedenis (bij overschreven bestand)
4. Aantal bestanden        : Enkel bestand / Grote map (overweeg OneDrive herstellen <30 dagen)
```

## Voorbeeld

```text output
Ticketnummer     : M2612-0342
Melder           : M. Bakker (HR)
Probleem         : Map "Beoordelingen 2026" is verdwenen uit Verkenner en staat niet in de Windows-prullenbak.

Diagnose:
- Map stond in OneDrive - Bedrijfsnaam\Documenten.
- In OneDrive Web stond de map niet in de eerste-faseprullenbak (melder had prullenbak geleegd).
- In de Prullenbak voor de tweede fase was de map nog aanwezig (verwijderd op 04-12-2026).

Oplossing:
- Map "Beoordelingen 2026" geselecteerd in Prullenbak voor de tweede fase en op Herstellen geklikt.
- Na 2 minuten was de map weer zichtbaar in OneDrive Web en via de OneDrive-syncclient ook in Windows Verkenner.
```

## Veelvoorkomende fouten

- Alleen in de lokale Windows-prullenbak kijken en concluderen dat het bestand definitief weg is.
- Vergeten te controleren of de map eigenlijk een SharePoint-snelkoppeling was; in dat geval staat het bestand in de SharePoint-siteprullenbak en niet in de persoonlijke OneDrive-prullenbak.
- Bij een overschreven bestand zoeken in de prullenbak in plaats van de `Versiegeschiedenis` te gebruiken.
- `Uw OneDrive herstellen` uitvoeren voor één enkel bestand, waardoor onbedoeld ook alle andere wijzigingen sinds dat tijdstip worden teruggedraaid.

## Controle achteraf

Controleer samen met de gebruiker of het herstelde bestand zowel in OneDrive Web als in Windows Verkenner weer opent en de juiste inhoud heeft. Controleer ook het OneDrive-wolkje in het systeemvak om zeker te weten dat de synchronisatie niet is gepauzeerd.

---
id: sd-fin-sharepoint-externe-gebruiker-opnieuw-uitnodigen
title: Externe gast kan niet meer inloggen op SharePoint of Teams
category: servicedesk
subcategory: OneDrive en SharePoint
description: Los aanmeldproblemen van externe B2B-gastgebruikers op SharePoint en Microsoft Teams op door gastaccountstatus, uitnodiging en browsercache te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [SharePoint Online, Microsoft Teams, Microsoft Entra ID, Microsoft 365]
tags: [gastgebruiker, B2B, externe toegang, SharePoint, Teams, opnieuw uitnodigen, Entra ID, aanmelden, cache, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [servicedesk-teams-gasttoegang-externe-vergadering-geblokkeerd, teams-aanmeldproblemen, sd-fin-m365-account-aanmelden-verkeerde-tenant]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe partners, leveranciers of klanten die eerder toegang hadden tot een SharePoint-site of Teams-omgeving krijgen soms plotseling foutmeldingen zoals `Toegang geweigerd`, `Uw account is niet gevonden in de directory` of een eindeloze aanmeldlus. Dit gebeurt vaak na een e-mailadreswijziging bij de partner, een verlopen MFA-registratie of een niet-voltooide B2B-uitnodiging. Met dit stappenplan herstel je de toegang veilig.

> [!VERIFIEER]
> Controleer altijd of het gastaccount nog steeds zakelijk toegang mag hebben en verifieer bij de interne site- of teameigenaar voordat je een uitnodiging opnieuw verstuurt of MFA reset.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gast krijgt `Toegang geweigerd` terwijl e-mailadres klopt | Gast staat in SharePoint nog gekoppeld aan een oud SID/UPN na verwijdering en heraanmaak van het account | Verwijder verouderde gebruikersvermelding op de SharePoint-site of nodig opnieuw uit |
| Aanmelden blijft hangen in een lus of toont verkeerde organisatie | Browser gebruikt gecachete sessiecookies van de eigen organisatie van de gast | Laat de gast testen in een InPrivate/Incognito-venster met directe link naar de site |
| Status van gastaccount staat op `PendingAcceptance` | Uitnodigingsmail is nooit geaccepteerd of belandde in spam | Verstuur de uitnodiging opnieuw vanuit Microsoft Entra ID (`Opnieuw uitnodigen`) |
| Gast meldt nieuwe telefoon en kan MFA niet voltooien | MFA-registratie van de gast staat nog op het oude toestel in onze tenant | Laat 2e lijn MFA-herregistratie vereisen (`Require re-register multifactor authentication`) |
| Gast heeft een nieuw e-mailadres bij hetzelfde bedrijf | Oud gastaccount in Entra ID komt niet overeen met het huidige inlogadres | Reset de inwisselstatus (`Reset redemption status`) of vervang het gastaccount |

## Stappenplan

1. Vraag de externe gebruiker om de SharePoint- of Teams-link eerst te openen in een nieuw **InPrivate- of Incognito-venster** en precies door te geven welke foutmelding of foutcode in beeld verschijnt.
2. Controleer in het Microsoft Entra-beheercentrum (`Gebruikers > Alle gebruikers`, filter op `Gebruikerstype = Gast`) of het gastaccount bestaat, ingeschakeld is (`Account ingeschakeld = Ja`) en wat de `Inwisselstatus` (`ExternalUserState`) is.
3. Met Microsoft Graph PowerShell (lezen) controleer je de status van het gastaccount snel met:

```powershell safe
Get-MgUser -Filter "userType eq 'Guest' and mail eq 'gast@partner.nl'" -Property DisplayName,UserPrincipalName,ExternalUserState,AccountEnabled |
    Select-Object DisplayName, UserPrincipalName, ExternalUserState, AccountEnabled
```

4. Staat de status op `PendingAcceptance` of heeft de partner recent zijn Microsoft 365-tenant of e-mailadres gewijzigd:
   - Open het gastaccount in Microsoft Entra ID.
   - Kies bij `B2B-samenwerking` voor `Inwisselstatus opnieuw instellen` (`Reset redemption status`) of klik op `Uitnodiging opnieuw verzenden`.
   - Kopieer de directe uitnodigingslink of laat de uitnodigingsmail opnieuw versturen.
5. Kan de gast niet langs de tweestapsverificatie (MFA) komen, laat een beheerder in Microsoft Entra ID bij het gastaccount onder `Verificatiemethoden` kiezen voor `Opnieuw registreren voor meervoudige verificatie vereisen`.
6. Controleer daarna of het gastaccount nog lid is van het juiste Team of de juiste SharePoint-bezoekers-/ledengroep.

## Voorbeeld

```text output
Ticketnummer     : M2612-0351
Melder           : K. Smit (Intern contactpersoon voor externe accountant)
Probleem         : Externe gast (a.jansen@accountantskantoor.nl) krijgt "Uw account is niet gevonden" bij openen SharePoint-map.

Diagnose:
- In Entra ID bestond het gastaccount met ExternalUserState = Accepted.
- Externe partij gaf aan dat hun organisatie recent is gemigreerd naar een nieuwe Microsoft 365-tenant.
- Daardoor kwam het oude B2B-identiteitstoken niet meer overeen.

Oplossing:
- In Microsoft Entra ID op het gastaccount "Inwisselstatus opnieuw instellen" (Reset redemption status) uitgevoerd.
- Gast heeft de nieuwe uitnodigingslink geopend in een InPrivate-venster en opnieuw geaccepteerd.
- Toegang tot SharePoint-map direct hersteld zonder rechten opnieuw te hoeven toekennen.
```

## Veelvoorkomende fouten

- Het gastaccount direct verwijderen en opnieuw aanmaken in plaats van `Inwisselstatus opnieuw instellen` te gebruiken, waardoor bestaande SharePoint-machtigingen en Teams-lidmaatschappen verloren gaan.
- Vergeten te vragen of de externe gebruiker in een InPrivate-venster test, waardoor een gecachete browsersessie het echte probleem maskeert.
- Een externe gebruiker zonder verificatie bij de interne eigenaar opnieuw toegang geven tot gevoelige SharePoint-sites.
- Alleen in SharePoint kijken terwijl de blokkade in Entra ID Conditional Access of MFA zit.

## Escalatie en afronding

Laat de externe gebruiker bevestigen dat zowel de SharePoint-documenten als (indien van toepassing) het Microsoft Team weer toegankelijk zijn. Blijft de aanmelding geblokkeerd met een Conditional Access-melding (zoals een vereiste voor een compatibel apparaat), escaleer dan naar de 2e lijn (Identity/Entra-beheer) inclusief de gebruikersnaam, het exacte tijdstip van de mislukte aanmelding en de foutcode.

---
id: sd-fin-planner-loop-to-do-sync-probleem
title: Microsoft Planner en Loop-componenten laden niet in Teams of Outlook
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Verhelp laadfouten en synchronisatieproblemen van Microsoft Planner, Loop en To Do in Teams en Outlook door cookies, Teams-cache en serviceplannen te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Planner, Microsoft Loop, Microsoft Teams, Microsoft Outlook]
tags: [Planner, Loop, To Do, Teams, Outlook, cookies, derde partij, cache, licentie, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [m365-licenties-toewijzen, teams-aanmeldproblemen, sd-fin-m365-copilot-knop-ontbreekt-office]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Planner, Microsoft Loop-componenten en Microsoft To Do draaien als ingesloten webapps binnen Teams en Outlook. Wanneer deze onderdelen blijven hangen op een laadscherm, een foutmelding geven over aanmelden of taken niet synchroniseren, ligt de oorzaak vaak bij geblokkeerde cookies van derden, een beschadigde Teams-cache of een uitgeschakeld serviceplan in de Microsoft 365-licentie.

> [!VERIFIEER]
> Organisaties kunnen Microsoft Loop-componenten bewust uitschakelen via Cloud Policy of SharePoint-instellingen. Controleer altijd of Loop binnen de organisatie is vrijgegeven voordat je het als storing behandelt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Planner of Loop blijft eindeloos laden in Outlook op het web of Teams Web | Cookies van derden (`Third-party cookies`) zijn geblokkeerd in Edge of Chrome | Sta cookies voor Microsoft-domeinen toe in de browserinstellingen |
| Loop-component toont `U hebt geen toegang` of laadt niet in Teams-chat | Serviceplan `Microsoft Loop` of `OneDrive` is uitgeschakeld op de gebruikerslicentie | Controleer de toegewezen apps onder de Microsoft 365-licentie |
| Planner-taken synchroniseren niet tussen Teams en To Do | Verouderde sessie of beschadigde lokale Teams-cache | Meld af in Teams, wis de Teams-cache en meld opnieuw aan |
| Alleen externe gasten zien de Loop-component niet | Loop-componenten worden opgeslagen als `.loop`-bestand in OneDrive/SharePoint; extern delen kan beperkt zijn | Controleer de deelrechten van het onderliggende `.loop`-bestand |
| Fout bij openen van Planner-tabblad in een specifiek Teams-kanaal | Onderliggende Microsoft 365-groep of Planner-koppeling is verbroken | Test of het plan wel direct opent via `https://planner.cloud.microsoft` |

## Stappenplan

1. Laat de gebruiker eerst direct testen in de browser via `https://planner.cloud.microsoft`, `https://loop.cloud.microsoft` of `https://to-do.office.com`. Zo stel je vast of de dienst zelf werkt of dat alleen de integratie in Teams/Outlook faalt.
2. Controleer in het Microsoft 365-beheercentrum (`Gebruikers > Actieve gebruikers > Licenties en apps > Apps`) of de relevante serviceplannen zijn aangevinkt:
   - `Microsoft Planner`
   - `Microsoft Loop`
   - `To-Do (Plan 2)` (of gelijkwaardig binnen de licentie)
   - `SharePoint` en `Exchange Online` (vereist voor opslag en taaksynchronisatie)
3. Werkt het in de browser niet door een aanmeldlus, controleer dan de cookie-instellingen in Microsoft Edge (`edge://settings/content/cookies`) of Chrome en zorg dat cookies van derden niet streng worden geblokkeerd voor `[*.]microsoft.com`, `[*.]office.com` en `[*.]sharepoint.com`.
4. Laadt Planner of Loop wel in de browser maar niet in de nieuwe Microsoft Teams desktop-app op Windows 11, sluit Teams volledig af en wis de lokale cache:

```powershell safe
# Sluit eerst Microsoft Teams via het systeemvak (Rechtsklik > Afsluiten)
$teamsCache = "$env:LOCALAPPDATA\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams"
if (Test-Path $teamsCache) {
    Get-ChildItem -Path $teamsCache | Select-Object Name, LastWriteTime
}
```

5. Verwijder na controle de inhoud van de map `MSTeams` (of gebruik `Instellingen > Apps > Geïnstalleerde apps > Microsoft Teams > Geavanceerde opties > Opnieuw instellen`) en start Teams opnieuw op.
6. Test opnieuw het openen van het Planner-tabblad en het invoegen van een Loop-component in een Teams-chat of Outlook-bericht.

## Voorbeeld

```text output
Ticketnummer     : M2612-0360
Melder           : S. Hendriks (Projectondersteuning)
Probleem         : Planner-tabblad in Teams blijft wit en Loop-takenlijst laadt niet in Outlook Web.

Diagnose:
- Direct openen van planner.cloud.microsoft in Edge werkte wel, maar ingesloten in Outlook Web kwam een aanmeldlus.
- In Edge stonden "Cookies van derden blokkeren" volledig aan zonder uitzonderingen.
- Licentieserviceplannen (Planner, Loop, To-Do) stonden actief in M365 Admin Center.

Oplossing:
- In Edge uitzondering toegevoegd voor [*.]microsoft.com en [*.]office.com.
- In Windows via Geinstalleerde apps > Microsoft Teams > Opnieuw instellen de Teams-cache ververst.
- Planner-tabblad en Loop-componenten laden nu binnen enkele seconden.
```

## Veelvoorkomende fouten

- Alleen naar de hoofdlicentie kijken (bijv. Microsoft 365 E3) zonder de uitklaplijst `Apps` te openen om te zien of `Microsoft Loop` of `Planner` los is uitgevinkt.
- Het oude Teams Classic-cachepad (`%APPDATA%\Microsoft\Teams`) wissen terwijl de gebruiker al op de nieuwe Microsoft Teams-client werkt.
- Vergeten dat Loop-componenten bestanden in OneDrive/SharePoint zijn; als OneDrive nog niet is ingericht voor een nieuwe gebruiker, kan deze geen Loop-componenten aanmaken.
- Geen onderscheid maken tussen een organisatiebeleid dat Loop blokkeert en een echte technische storing.

## Controle achteraf

Laat de gebruiker een testtaak aanmaken in Planner en controleren of deze zichtbaar wordt onder `Aan mij toegewezen` in Microsoft To Do. Laat ook een Loop-component openen in Teams of Outlook. Noteer in het ticket of het probleem is opgelost door cookie-instellingen, cacheherstel of een licentieaanpassing.

---
id: sd-fin-forms-enquete-extern-delen-geblokkeerd
title: Microsoft Forms geeft 'U hebt geen machtiging' voor externe respondenten
category: servicedesk
subcategory: Microsoft 365 en Outlook
description: Los het probleem op waarbij externe ontvangers een Microsoft Forms-formulier niet kunnen invullen door deelinstellingen, bestandsuploadvragen en tenantbeleid te controleren.
kind: troubleshooting
platform: Microsoft 365
difficulty: beginner
tech: [Microsoft Forms, Microsoft 365]
tags: [Microsoft Forms, enquete, extern delen, machtiging, iedereen kan antwoorden, bestandsupload, tenantbeleid, link, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-fin-sharepoint-externe-gebruiker-opnieuw-uitnodigen, sd-fin-m365-account-aanmelden-verkeerde-tenant]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een medewerker een enquête, aanmeldformulier of klanttevredenheidsonderzoek in Microsoft Forms verstuurt naar externe ontvangers, krijgen respondenten soms de melding `U hebt geen machtiging om dit formulier weer te geven of erop te reageren`. Dit heeft bijna altijd te maken met de deelinstelling van het formulier, een vraagtype dat extern delen blokkeert of een organisatiebrede instelling in Microsoft 365.

> [!VERIFIEER]
> Sommige organisaties blokkeren extern delen in Microsoft Forms bewust vanuit privacy- of AVG-beleid. Controleer de lokale werkafspraken voordat je een wijziging op tenantniveau aanvraagt.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Externe ontvanger moet inloggen of krijgt `U hebt geen machtiging` | Formulier staat op `Alleen personen in mijn organisatie kunnen antwoorden` | Wijzig onder `Antwoorden verzamelen` de optie naar `Iedereen kan antwoorden` |
| De optie `Iedereen kan antwoorden` is grijs en niet aanklikbaar | Het formulier bevat een vraag van het type `Bestand uploaden` | Verwijder de vraag `Bestand uploaden` (deze werkt alleen intern) |
| Optie `Iedereen kan antwoorden` is bij alle formulieren grijs | Extern delen is op organisatieniveau uitgeschakeld in Microsoft 365 Admin Center | Controleer tenantbeleid (`Organisatie-instellingen > Microsoft Forms`) en escaleer indien gewenst |
| Externe ontvanger kan formulier niet openen terwijl instelling wel klopt | Medewerker heeft de verkeerde link gedeeld (bijv. samenwerkingslink/bewerken in plaats van antwoordlink) | Laat de medewerker de link kopiëren via de knop `Antwoorden verzamelen` |
| Formulier gaf gisteren geen fout, maar vandaag wel | Einddatum van het formulier is verstreken of `Antwoorden accepteren` is uitgezet | Controleer `Instellingen` (drie puntjes rechtsboven) op begin- en einddatum |

## Stappenplan

1. Laat de maker van het formulier het betreffende formulier openen in `https://forms.office.com`.
2. Klik rechtsboven op `Antwoorden verzamelen` (voorheen `Delen`).
3. Controleer welke optie is geselecteerd:
   - Voor externe ontvangers zonder organisatieaccount moet `Iedereen kan antwoorden` geselecteerd zijn.
4. Is `Iedereen kan antwoorden` grijs (uitgeschakeld)? Controleer dan deze twee oorzaken:
   - Loop alle vragen in het formulier langs op een vraag van het type `Bestand uploaden`. Microsoft Forms staat geen anonieme of externe bestandsuploads toe; zodra deze vraag wordt verwijderd, wordt `Iedereen kan antwoorden` weer beschikbaar.
   - Bevat het formulier geen bestandsuploadvraag en blijft de optie grijs, dan is extern delen uitgeschakeld op tenantniveau in het Microsoft 365-beheercentrum (`Instellingen > Organisatie-instellingen > Services > Microsoft Forms > Extern delen`).
5. Klik rechtsboven op de drie puntjes (`...`) > `Instellingen` en controleer of `Antwoorden accepteren` aan staat en of een eventuele einddatum nog in de toekomst ligt.
6. Kopieer de nieuwe antwoordlink via `Antwoorden verzamelen > Koppeling kopiëren` en test deze zelf in een **InPrivate- of Incognito-venster** (zonder ingelogd te zijn).

```text safe
=== SNELTEST FORMS EXTERN DELEN ===
1. Open een InPrivate/Incognito-venster in Edge of Chrome.
2. Plak de gedeelde Forms-link in de adresbalk.
3. Verwacht resultaat: het formulier opent direct ZONDER Microsoft-inlogscherm.
4. Verschijnt er wel een inlogscherm? Dan staat het formulier nog op intern
   of is de verkeerde (samenwerkings)link gekopieerd.
```

## Voorbeeld

```text output
Ticketnummer     : M2612-0369
Melder           : E. Brouwer (Communicatie)
Probleem         : Externe genodigden voor klantendag krijgen "U hebt geen machtiging" bij het aanmeldformulier.

Diagnose:
- Melder had "Iedereen kan antwoorden" willen kiezen, maar deze optie was grijs.
- Bij vraag 6 bleek een vraagtype "Bestand uploaden" (voor logo-upload) te zijn toegevoegd.

Oplossing:
- Met melder afgestemd om de bestandsuploadvraag te verwijderen en respondenten te vragen het logo apart te mailen.
- Optie "Iedereen kan antwoorden" werd direct klikbaar en ingeschakeld.
- Nieuwe link getest in InPrivate-venster: formulier opende zonder inlogscherm.
```

## Veelvoorkomende fouten

- De URL uit de adresbalk van de bewerkmodus kopiëren en doorsturen in plaats van de officiële link via `Antwoorden verzamelen`.
- Niet opmerken dat één enkele `Bestand uploaden`-vraag het hele formulier vergrendelt voor externe respondenten.
- Alleen testen terwijl je zelf bent ingelogd met je eigen zakelijke Microsoft 365-account, waardoor het formulier voor jou wel werkt maar voor externen niet.
- De optie `Naam vastleggen` verwachten bij externe anonieme formulieren; voor externe respondenten moet je een eigen tekstvraag voor naam en e-mailadres toevoegen.

## Controle achteraf

Test de definitieve link samen met de gebruiker in een InPrivate-venster en bevestig dat het formulier zonder inloggen zichtbaar is. Leg in het ticket vast welke instelling is aangepast of escaleer naar M365-beheer als extern delen bewust op tenantniveau moet worden beoordeeld.

---
id: sd-fin-outlook-mobile-agenda-kleuren-sync
title: Gedeelde agenda of categoriekleuren niet zichtbaar in Outlook Mobile
category: servicedesk
subcategory: Mobiel en macOS
description: Los synchronisatieproblemen op waarbij een gedeelde agenda of categoriekleuren ontbreken in de Outlook-app op iOS en Android.
kind: troubleshooting
platform: iOS / Android
difficulty: gemiddeld
tech: [Outlook Mobile, Exchange Online, iOS, Android]
tags: [Outlook Mobile, gedeelde agenda, categorieen, kleuren, synchronisatie, iOS, Android, Exchange Online, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [outlook-gedeelde-mailbox-diagnose, email-outlook-problemen-diagnosepad, sd-fin-outlook-gedeelde-mailbox-verzenden-als]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers werken op hun laptop met gekleurde agendacategorieën en gedeelde agenda's van collega's of directie, maar zien deze op hun smartphone in Outlook Mobile niet of niet volledig terug. Met dit artikel controleer je de juiste manier van toevoegen, het rechtenniveau en het resetten van de lokale synchronisatie in Outlook voor iOS en Android.

> [!VERIFIEER]
> Ondersteuning voor agendacategoriekleuren en gedeelde agenda's in Outlook Mobile hangt af van de app-versie en of de agenda via het moderne Exchange Online-deelmodel (REST) is gedeeld. Zorg dat de app altijd up-to-date is.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Gedeelde agenda is wel zichtbaar in desktop-Outlook, maar niet op telefoon | Gedeelde agenda wordt niet automatisch toegevoegd in Outlook Mobile | Voeg de agenda handmatig toe via het agenda-icoon > `+` > `Gedeelde agenda's toevoegen` |
| Gedeelde agenda staat wel in de lijst, maar toont geen afspraken of foutmelding | Agenda is gedeeld met verouderde delegatiemethode of gebruiker heeft onvoldoende rechten | Controleer rechten (`Kan alle details weergeven`) en accepteer de deeluitnodiging opnieuw in OWA |
| Categoriekleuren ontbreken of kloppen niet op de telefoon | Outlook Mobile-app is verouderd of lokale accountcache loopt achter | Update Outlook Mobile via App Store / Play Store en gebruik `Account opnieuw instellen` |
| Afspraken in een gedeelde agenda tonen geen categoriekleuren van de collega | Categorieën zijn per postvak/gebruiker opgeslagen; in gedeelde agenda's zijn eigen kleurdefinities niet altijd identiek zichtbaar | Leg uit hoe master-categorielijsten werken en test in Outlook op het web ter vergelijking |
| Gebruiker gebruikt de standaard Apple Mail/Agenda-app in plaats van Outlook Mobile | Native iOS/Android-agenda ondersteunt gedeelde Exchange-agenda's en Outlook-categoriekleuren niet volledig | Adviseer om de officiële Microsoft Outlook-app te gebruiken |

## Stappenplan

1. Controleer eerst of de gebruiker de officiële **Microsoft Outlook**-app gebruikt en of deze is bijgewerkt naar de nieuwste versie in de Apple App Store of Google Play Store.
2. Controleer in **Outlook op het web** (`https://outlook.office.com`) of de gedeelde agenda en de categoriekleuren daar wel correct zichtbaar zijn. Zo sluit je uit dat het probleem in Exchange Online zit.
3. Voeg de gedeelde agenda correct toe in Outlook Mobile:
   - Open Outlook Mobile en tik onderaan op het **Agenda**-pictogram.
   - Tik linksboven op het profiel- of zijmenu-icoon.
   - Tik op het agenda-pluspictogram (`+`) en kies `Gedeelde agenda's toevoegen`.
   - Zoek de naam of het e-mailadres van de collega en tik op het plusje naast het resultaat.
   - Zorg dat het vinkje voor de nieuw toegevoegde agenda aan staat in het zijmenu.
4. Ontbreken nieuwe afspraken of categoriekleuren nog steeds, voer dan een veilige accountreset uit binnen Outlook Mobile (hierbij gaan geen e-mails verloren):
   - Ga in Outlook Mobile naar `Instellingen` (tandwiel) > tik op het zakelijke account.
   - Tik op `Account opnieuw instellen` (`Reset Account`).
   - Sluit de app volledig af en open deze opnieuw; wacht 2 tot 5 minuten tot de agenda opnieuw is gesynchroniseerd.
5. Helpt `Account opnieuw instellen` niet, verwijder dan het account uit Outlook Mobile (via `Instellingen > Account > Account verwijderen`) en voeg het opnieuw toe met zakelijk e-mailadres en MFA.

```text safe
=== CONTROLELIJST OUTLOOK MOBILE AGENDA & KLEUREN ===
- App-type           : Microsoft Outlook Mobile (niet standaard iOS/Android Agenda)
- App-versie         : Bijgewerkt via App Store / Play Store / Bedrijfsportal
- Test in OWA        : Gedeelde agenda en kleuren zichtbaar in outlook.office.com? [Ja/Nee]
- Toegevoegd via     : Agenda > Zijmenu > + > Gedeelde agenda's toevoegen
- Herstelactie       : Instellingen > Account > Account opnieuw instellen uitgevoerd
```

## Voorbeeld

```text output
Ticketnummer     : M2612-0374
Melder           : H. de Boer (Directiesecretariaat)
Probleem         : Gedeelde agenda van directeur en kleurcategorieen niet zichtbaar op iPhone.

Diagnose:
- In Outlook op het web waren de gedeelde agenda en categoriekleuren wel zichtbaar.
- Op de iPhone was Outlook Mobile 4 maanden niet bijgewerkt en was de gedeelde agenda nog niet handmatig toegevoegd in het zijmenu.

Oplossing:
- Outlook Mobile bijgewerkt via de App Store.
- Via Agenda > Zijmenu > + > Gedeelde agenda's toevoegen de directieagenda gekoppeld.
- Account opnieuw instellen uitgevoerd om de nieuwste categoriekleuren te synchroniseren.
- Gedeelde agenda en kleuren direct zichtbaar in de app.
```

## Veelvoorkomende fouten

- Verwachten dat een gedeelde agenda die in desktop-Outlook is geopend automatisch ook in Outlook Mobile verschijnt zonder deze daar toe te voegen.
- Proberen Outlook-categoriekleuren te laten werken in de standaard Apple Agenda-app of Google Agenda-app.
- Direct het hele toestel opnieuw inschrijven in Intune terwijl een simpele `Account opnieuw instellen` in Outlook Mobile het synchronisatieprobleem oplost.
- Niet testen in Outlook op het web, waardoor een rechtenprobleem in Exchange Online onopgemerkt blijft.

## Controle achteraf

Laat de gebruiker een testafspraak met een kleurcategorie bekijken op zowel Outlook op het web als Outlook Mobile en controleer of de gedeelde agenda de huidige week correct toont. Noteer de app-versie en uitgevoerde stappen in het ticket.

---
id: sd-fin-office-taal-interface-wijzigen
title: Menutaal van Microsoft 365 Apps wijzigen van Engels naar Nederlands
category: servicedesk
subcategory: Windows 11 en werkplek
description: Wijzig de weergave- en bewerkingstaal van Word, Excel, PowerPoint en Outlook van Engels naar Nederlands zonder Microsoft 365 opnieuw te installeren.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Microsoft 365 Apps, Windows 11, Office Click-to-Run]
tags: [Office, Microsoft 365, taal wijzigen, Nederlands, Engels, weergavetaal, Language Accessory Pack, spellingscontrole, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [sd-fin-m365-copilot-knop-ontbreekt-office, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Nieuwe of opnieuw ingerichte Windows-laptops starten soms met Microsoft 365 Apps in het Engels terwijl de gebruiker liever in het Nederlands werkt (of andersom). Je hoeft Office hiervoor niet te verwijderen en opnieuw te installeren: via de ingebouwde taalinstellingen in Office kun je een taalpakket toevoegen en als standaard weergavetaal instellen.

> [!VERIFIEER]
> Het installeren van een nieuw Office-taalpakket kan in beheerde omgevingen beheerdersrechten of een pakket uit Software Center / Bedrijfsportal vereisen. Controleer eerst of `Nederlands` al lokaal is geïnstalleerd.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Menu's in Word, Excel en Outlook staan in het Engels terwijl Windows Nederlands is | Office-weergavetaal staat op `Engels` boven `Nederlands` of op een specifieke taal in plaats van `Overeenkomen met Microsoft Windows` | Zet `Nederlands` bovenaan in `Bestand > Opties > Taal` en herstart Office |
| Nederlands staat wel bij Bewerkingstaal, maar niet bij Office-weergavetaal | Het Nederlandse weergavetaalpakket is nog niet geïnstalleerd | Klik op `Een taal toevoegen` onder Office-weergavetaal of installeer via Bedrijfsportal |
| Taal in Word is aangepast, maar Outlook-mappen blijven Engels (`Inbox`, `Sent Items`) | Exchange Online-postvaktaal staat nog op Engels | Wijzig de taal in Outlook op het web en vink `Naam van standaardmappen wijzigen` aan |
| Alleen de spellingscontrole staat op Engels | Alleen de `Ontwerptalen en taalprogramma's voor Office` staan verkeerd | Voeg `Nederlands` toe als voorkeurstaal voor bewerken en stel in als standaard |

## Stappenplan

1. Controleer eventueel met PowerShell welke Office-taal (`ClientCulture`) en producten momenteel zijn geïnstalleerd:

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration" |
    Select-Object ClientCulture, ProductReleaseIds, VersionToReport
```

2. Open een willekeurige Office-applicatie (bijvoorbeeld Word) en ga naar `File > Options > Language` (of `Bestand > Opties > Taal`).
3. Kijk onder **Office display language** (`Office-weergavetaal`):
   - Staat `Dutch (Netherlands)` / `Nederlands (Nederland)` al in de lijst? Selecteer deze en klik op `Set as Preferred` (`Instellen als voorkeur`).
   - Staat `Nederlands` er nog niet bij? Klik op `Add a language...` (`Een taal toevoegen...`), kies `Nederlands (Nederland)` en klik op `Install` (`Installeren`). Wacht tot de Click-to-Run-installer het taalpakket heeft gedownload en toegepast.
4. Controleer direct daaronder bij **Office authoring languages and proofing** (`Ontwerptalen en taalprogramma's voor Office`) of `Nederlands (Nederland)` ook als voorkeurstaal voor spellingscontrole is ingesteld.
5. Klik op `OK` en sluit **alle** Office-applicaties volledig af (inclusief Outlook, Word, Excel, PowerPoint en OneNote).
6. Start Word en Outlook opnieuw op om te controleren of de linten en menu's nu in het Nederlands staan.
7. Blijven de standaardmapnamen in Outlook (`Inbox`, `Sent Items`, `Deleted Items`) in het Engels staan?
   - Open Outlook op het web (`https://outlook.office.com`).
   - Ga naar `Instellingen` (tandwiel) > `Algemeen > Taal en tijd`.
   - Selecteer `Nederlands (Nederland)`, vink de optie aan om standaardmappen te hernoemen naar de gekozen taal en klik op `Opslaan`.

## Voorbeeld

```text output
Ticketnummer     : M2612-0381
Melder           : D. Vermeulen (Administratie)
Probleem         : Word, Excel en Outlook staan na laptopwissel volledig in het Engels.

Diagnose:
- ClickToRun ClientCulture toonde en-US.
- Nederlands (Nederland) was nog niet toegevoegd onder Office display language.
- Postvakmapnamen in Exchange stonden ook op Engels (Inbox / Sent Items).

Oplossing:
- Via Word > File > Options > Language > Add a language het pakket Nederlands (Nederland) geinstalleerd en op Preferred gezet.
- Alle Office-apps herstart; menu's staan nu in het Nederlands.
- In Outlook op het web taal op Nederlands gezet met hernoemen van standaardmappen (Postvak IN / Verzonden items).
```

## Veelvoorkomende fouten

- Alleen de Windows-taal wijzigen terwijl Office op een vaste Engelse weergavetaal staat (in plaats van `Match Microsoft Windows`).
- Vergeten om alle open Office-toepassingen (inclusief Outlook op de achtergrond) af te sluiten, waardoor de taalwijziging niet zichtbaar wordt.
- Denken dat de Engelse mapnamen in Outlook (`Inbox`, `Drafts`) vanzelf veranderen na het aanpassen van de lokale Office-taal; deze komen uit Exchange Online.
- Microsoft 365 volledig de-installeren en opnieuw installeren terwijl een lichtgewicht taalpakket voldoende is.

## Controle achteraf

Open samen met de gebruiker Word, Excel en Outlook om te bevestigen dat de linten, menu's, spellingscontrole en Outlook-standaardmappen in het Nederlands staan. Noteer in het ticket dat het taalpakket en (indien van toepassing) de OWA-maptaal zijn aangepast.

---
id: sd-fin-m365-account-aanmelden-verkeerde-tenant
title: Gebruiker blijft automatisch inloggen bij een verkeerde organisatie (tenant)
category: servicedesk
subcategory: Browsers en webapps
description: Voorkom dat een gebruiker automatisch blijft aanmelden bij een verkeerde Microsoft 365-organisatie in browser of Teams door sessies, werkaccounts en browserprofielen te scheiden.
kind: troubleshooting
platform: Microsoft 365
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Edge, Microsoft Teams, Windows 11]
tags: [tenant, verkeerde organisatie, aanmelden, SSO, browserprofiel, werkaccount, dsregcmd, Entra ID, Teams, servicedesk]
wp: [B1-K1-W2, B1-K1-W3]
related: [teams-aanmeldproblemen, sd-fin-sharepoint-externe-gebruiker-opnieuw-uitnodigen, sd-fin-m365-copilot-knop-ontbreekt-office]
status: practice
errorcodes: []
source: Microsoft Support en ITIL-servicedeskpraktijk | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers die ook gast zijn bij een klant, een tweede opdrachtgever hebben of een oud account op hun laptop gebruiken, worden door Single Sign-On (SSO) soms automatisch ingelogd bij de verkeerde Microsoft 365-organisatie (tenant). Daardoor zien ze de verkeerde SharePoint-sites, ontbreken Teams-kanalen of krijgen ze foutmeldingen dat hun licentie of app niet beschikbaar is. Dit artikel helpt je om de aanmeldsessie en Windows-accountkoppeling netjes te scheiden.

> [!VERIFIEER]
> Verwijder onder `Toegang tot werk of school` nooit het primaire beheerde bedrijfsaccount van een Intune- of Entra-gekoppeld apparaat zonder overleg met de 2e lijn, omdat daarmee het apparaatbeheer kan wegvallen.

## Diagnose en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Directe actie |
| --- | --- | --- |
| Browser opent `office.com` of SharePoint steeds met account van klant of oud werk | Actieve Microsoft-sessiecookie of verkeerd Edge/Chrome-profiel met automatische SSO | Gebruik een apart browserprofiel per organisatie en meld het verkeerde account af |
| Teams opent telkens in de gastorganisatie in plaats van de eigen organisatie | Gebruiker is eerder gewisseld van tenant in Teams en staat nog in die context | Klik rechtsboven op het profielicoon in Teams en kies de eigen organisatie |
| Alle Office-apps en Edge blijven hardnekkig een tweede zakelijk account aanbieden | Het andere account staat geregistreerd onder Windows `Toegang tot werk of school` | Verwijder alleen het overbodige secundaire werkaccount uit Windows-instellingen |
| Directe link naar SharePoint of portal stuurt gebruiker naar verkeerde inlogpagina | Geen `domain_hint` in URL en meerdere Microsoft-accounts actief in dezelfde browser | Open een InPrivate-venster of gebruik een gescheiden browserprofiel |

## Stappenplan

1. Controleer eerst in welke applicatie het probleem optreedt: alleen in de browser, in Microsoft Teams of in alle Office-apps op Windows.
2. Controleer op Windows 10/11 via de opdrachtprompt of PowerShell bij welke primaire tenant het apparaat is aangesloten:

```cmd safe
dsregcmd /status
```

   Let in de uitvoer onder `Device State` en `Tenant Details` op `TenantName` en onder `User State` op `WorkplaceJoined`.
3. Controleer in Windows `Instellingen > Accounts > Toegang tot werk of school`:
   - Laat het primaire bedrijfsaccount (waarbij `Beheerd door...` of `Verbonden met [eigen organisatie]` staat) **altijd** staan.
   - Staat er een extra werk- of schoolaccount van een oude werkgever of externe klant dat niet meer nodig is? Klik erop en kies `Verbinding verbreken`.
4. Los het probleem in **Microsoft Edge** (of Chrome) structureel op door gescheiden browserprofielen in te richten:
   - Klik rechtsboven op het profielicoon in Edge en kies `Profiel toevoegen`.
   - Maak één profiel voor de eigen organisatie en eventueel een tweede profiel voor externe klantportalen.
   - Meld in het eigen werkprofiel op `https://portal.office.com` alle vreemde accounts af (`Afmelden en account vergeten`).
5. Los het probleem in **Microsoft Teams** op:
   - Klik rechtsboven op het profielicoon in Teams.
   - Controleer onder `Accounts en organisaties` welke organisatie actief is en schakel terug naar de eigen organisatie.
   - Blijft Teams het verkeerde account forceren, meld volledig af in Teams en start Teams opnieuw op.
6. Gebruik bij snelle verificatie in de browser een directe tenant-hint via de adresbalk, bijvoorbeeld `https://portal.office.com/?domain_hint=contoso.nl` (vervang `contoso.nl` door het eigen organisatiedomein).

## Voorbeeld

```text output
Ticketnummer     : M2612-0392
Melder           : T. van Leeuwen (Consultancy)
Probleem         : Bij openen van SharePoint en office.com logt Edge steeds automatisch in bij klantorganisatie X.

Diagnose:
- dsregcmd /status toonde correct eigen TenantName voor de laptop.
- Onder Windows Instellingen > Accounts > Toegang tot werk of school stond het klantaccount van opdrachtgever X gekoppeld.
- Gebruiker werkte met beide accounts door elkaar in hetzelfde Edge-profiel.

Oplossing:
- Secundair klantaccount losgekoppeld onder Toegang tot werk of school (primair bedrijfsaccount intact gelaten).
- Apart Edge-profiel aangemaakt voor opdrachtgever X; in hoofdprofiel uitgelogd bij klantaccount en cookies voor login.microsoftonline.com gewist.
- SharePoint en office.com openen nu direct in de eigen organisatie.
```

## Veelvoorkomende fouten

- Per ongeluk het primaire bedrijfsaccount loskoppelen onder `Toegang tot werk of school`, waardoor Intune-beleid, Wi-Fi-certificaten of BitLocker-koppeling verstoord raken.
- Gebruikers met meerdere klantaccounts laten doorwerken in één enkel browserprofiel, waardoor SSO-conflicten steeds terugkomen.
- Alleen de browsergeschiedenis wissen zonder cookies voor `login.microsoftonline.com` te verwijderen of het account af te melden.
- Vergeten in Teams rechtsboven de organisatie-omschakelaar te controleren voordat je Teams opnieuw installeert.

## Controle achteraf

Laat de gebruiker de browser en Teams sluiten en opnieuw openen en controleer of `https://portal.office.com`, SharePoint en Teams nu automatisch in de juiste organisatie laden. Adviseer de gebruiker om externe klantaccounts voortaan uitsluitend in het aparte browserprofiel te gebruiken.
