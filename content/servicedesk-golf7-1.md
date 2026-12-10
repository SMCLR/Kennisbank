---
id: servicedesk-onedrive-opslagquotum-vol-opschonen-hulp
title: OneDrive-opslagquotum vol helpen opschonen bij eindgebruikers
category: servicedesk
subcategory: Microsoft 365
description: Begeleid eindgebruikers stap voor stap bij het analyseren en opschonen van een vol OneDrive-opslagquotum zodat synchronisatie weer werkt.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft 365, OneDrive, Windows 11]
tags: [onedrive, opslagquotum, storage full, opslag vol, opschonen, versiegeschiedenis, prullenbak, storage metrics, synchronisatie, microsoft 365, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-sharepoint-prullenbak-tweede-fase-herstel, servicedesk-teams-vergadering-opname-transcript-toegang]
status: practice
errorcodes: []
source: Microsoft 365 en Windows Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een vol OneDrive-opslagquotum blokkeert het uploaden van nieuwe bestanden, stopt de OneDrive-synchronisatie op Windows 11 en verhindert vaak het opslaan van Teams-opnamen. Met deze handleiding stel je vast waar de opslagruimte werkelijk naartoe gaat en help je de gebruiker veilig ruimte vrij te maken zonder dataverlies.

## Diagnose- en opschoonstappen

1. **Bevestig of het cloudquotum of de lokale schijf vol is.** Vraag de gebruiker naar de exacte melding. Een melding over weinig schijfruimte op `C:` los je op met OneDrive Bestanden op aanvraag (Ruimte vrijmaken), niet door cloudbestanden te verwijderen.
2. **Controleer de actuele bezetting in OneDrive voor het web.** Laat de gebruiker inloggen op Microsoft 365, OneDrive openen en via het tandwiel kiezen voor **OneDrive-instellingen** -> **Meer instellingen** -> **Opslagstatistieken** (`Storage Metrics`).
3. **Inspecteer de grootste mappen en bestanden.** Sorteer op grootte en let vooral op de map `Opnamen` (Teams-vergaderingen), `Bureaublad` of `Documenten` (via KFM-back-up gesynchroniseerd) en grote mediabestanden of ISO-images.
4. **Controleer versiegeschiedenis van grote bestanden.** In **Opslagstatistieken** zie je rechts naast een bestand **Versiegeschiedenis**. Grote PowerPoint-, video- of databasebestanden met honderden versies nemen soms tien keer zoveel ruimte in als het zichtbare bestand zelf.
5. **Leeg de eerste- en tweede-faseprullenbak na akkoord.** Verwijderde bestanden blijven meetellen voor het opslagquotum zolang ze in de prullenbak staan. Controleer eerst samen met de gebruiker of er niets belangrijks in staat voordat je ze definitief verwijdert.
6. **Verplaats teamdata naar SharePoint waar passend.** Bestanden die eigendom zijn van een afdeling horen thuis in een gedeelde SharePoint-documentbibliotheek en niet op het persoonlijke OneDrive-quotum van een medewerker.
7. **Hervat de synchronisatie op de werkplek.** Klik op het OneDrive-wolkje in het systeemvak van Windows 11 en kies **Synchronisatie hervatten** als deze gepauzeerd was. Controleer of het wachtrij-icoon verdwijnt.

> [!VERIFIEER]
> Het standaard OneDrive-quotum (vaak 1 TB of 5 TB) en een eventueel actief Microsoft Purview-bewaarbeleid verschillen per tenant. Bij een actief bewaarbeleid verhuizen verwijderde bestanden naar de `Preservation Hold Library`, die ook meetelt in het quotum en niet door de eindgebruiker kan worden geleegd.

### Overzicht van veelvoorkomende ruimtevreters

| Oorzaak | Controleplek | Eerstelijnsactie |
| --- | --- | --- |
| Prullenbak niet geleegd | OneDrive web -> Prullenbak (fase 1 en 2) | Na akkoord gebruiker definitief legen |
| Teams-opnamen gestapeld | Map `Opnamen` in OneDrive | Oude opnamen opschonen of verplaatsen naar Teams-kanaal |
| Veel bestandsversies | Opslagstatistieken -> Versiegeschiedenis | Oude tussentijdse versies verwijderen |
| Lokale C-schijf vol (misvatting) | Verkenner -> Deze pc -> `C:` | Bestanden op aanvraag -> Ruimte vrijmaken |
| Bewaarbeleid houdt data vast | Opslagstatistieken -> `Preservation Hold Library` | Escaleren naar tweedelijns Microsoft 365-beheer |

***

### Sjabloon voor ticketregistratie

```text safe
Melding: OneDrive-opslagquotum bereikt (synchronisatie geblokkeerd)
Gebruiker: [naam gebruiker]
Gemeten gebruik voor actie: [bijv. 1020 GB van 1024 GB]
Grootste verbruikers: [bijv. map Opnamen 410 GB, Prullenbak 290 GB]
Uitgevoerde acties:
- Opslagstatistieken samen met gebruiker doorgenomen
- Na mondeling akkoord Prullenbak (fase 1 en 2) geleegd
- Oude Teams-opnamen uit 2024 verwijderd
Gemeten gebruik na actie: [bijv. 610 GB van 1024 GB]
Status synchronisatie Windows 11: Actief en bijgewerkt
```

## Voorbeeld

```text output
OneDrive Opslagstatistieken (samenvatting sessie)
Totaal quotum:               1024,0 GB
Gebruikt voor opschonen:     1018,4 GB (99,5%)
- Documenten/Opnamen:         432,1 GB
- Prullenbak (fase 1 + 2):    315,8 GB
- Versiegeschiedenis PPTX:    112,4 GB

Na opschonen met gebruiker:
Gebruikt na opschonen:        645,2 GB (63,0%)
OneDrive-clientstatus:        "Uw bestanden zijn gesynchroniseerd"
```

## Veelvoorkomende fouten

- **Bestanden lokaal verwijderen zonder cloudcontrole:** Als de gebruiker bestanden verwijdert uit de OneDrive-map in Verkenner om lokale schijfruimte vrij te maken, worden ze ook in de cloud verwijderd. Gebruik voor lokale schijfruimte altijd **Ruimte vrijmaken**.
- **Tweede-faseprullenbak vergeten:** Na het legen van de eerste prullenbak blijft het quotum ongewijzigd totdat ook de tweede-faseprullenbak is geleegd.
- **Zomaar oude bestanden weggooien zonder overleg:** Laat de eindgebruiker altijd zelf beslissen en bevestigen welke bestanden weg mogen, en leg dit kort vast in het ticket.

## Controle achteraf

- Controleer in **Opslagstatistieken** of het beschikbare percentage ruimte weer ruim voldoende is (richtlijn: minimaal 15% vrij).
- Maak samen met de gebruiker een klein testbestand aan in OneDrive en controleer of dit binnen enkele seconden synchroniseert.
- Bevestig dat de waarschuwingsbalk over een volle opslag in OneDrive voor het web en op de Windows 11-werkplek is verdwenen.

---
id: servicedesk-sharepoint-prullenbak-tweede-fase-herstel
title: Verwijderde SharePoint-bestanden herstellen uit de tweede-faseprullenbak
category: servicedesk
subcategory: Microsoft 365
description: Herstel verwijderde mappen en documenten uit de eerste- en tweede-faseprullenbak van SharePoint Online volgens een veilige servicedeskprocedure.
kind: procedure
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft 365, SharePoint]
tags: [sharepoint, prullenbak, recycle bin, tweede fase, second stage, bestand herstellen, file recovery, verwijderde bestanden, siteverzameling, microsoft 365, servicedesk]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-onedrive-opslagquotum-vol-opschonen-hulp, servicedesk-teams-vergadering-opname-transcript-toegang]
status: practice
errorcodes: []
source: Microsoft 365 en Windows Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een medewerker per ongeluk een map of document uit een SharePoint-bibliotheek of Microsoft Teams-kanaal verwijdert en daarna de eerste prullenbak leegt, belanden de items in de tweede-faseprullenbak. Deze procedure beschrijft hoe je de exacte gegevens verzamelt, de herstelactie uitvoert of juist onderbouwd escaleert naar een siteverzamelingsbeheerder.

## Stappenplan voor herstel

1. **Verzamel de exacte herstelgegevens bij de melder.** Noteer de naam van de SharePoint-site of het Teams-kanaal, de bestands- of mapnaam, de oorspronkelijke maplocatie, de verwachte datum van verwijdering en wie het item heeft verwijderd.
2. **Controleer eerst de eerste-faseprullenbak van de site.** Open de betreffende SharePoint-site en klik in het linkermenu op **Prullenbak** (of via tandwiel -> **Site-inhoud** -> **Prullenbak**). Gebruik de zoekbalk of sorteer op **Verwijderd** om het item terug te vinden.
3. **Open de tweede-faseprullenbak als het item ontbreekt.** Scrol helemaal naar beneden in de eerste-faseprullenbak en klik op de link **Prullenbak in de tweede fase**. Deze link is alleen zichtbaar voor een siteverzamelingsbeheerder (Site Collection Administrator).
4. **Controleer op naamconflicten op de doellocatie.** Kijk in de oorspronkelijke map of iemand inmiddels een nieuw bestand of nieuwe map met exact dezelfde naam heeft aangemaakt. Herstel kan daardoor mislukken of verwarring veroorzaken.
5. **Selecteer de juiste items en kies Herstellen.** Vink het bestand of de bovenliggende map aan en klik bovenin op **Herstellen**. SharePoint plaatst het item terug op het oorspronkelijke pad met behoud van versiegeschiedenis.
6. **Escaleer direct bij ontbrekende rechten of verlopen termijn.** Zie je de tweede-faseprullenbak niet, of is het item meer dan 93 dagen geleden verwijderd, escaleer het ticket dan met alle verzamelde gegevens naar tweedelijns Microsoft 365-beheer.

> [!VERIFIEER]
> De standaard totale bewaartermijn van beide SharePoint-prullenbakken samen is doorgaans 93 dagen, maar opslaglimieten van de siteverzameling of aanvullend Microsoft Purview-bewaarbeleid en externe back-upoplossingen verschillen per organisatie.

### Vergelijking van herstelniveaus in SharePoint Online

| Herstelniveau | Benodigde rol | Maximale termijn (standaard) | Toepassing |
| --- | --- | --- | --- |
| Eerste-faseprullenbak | Site-lid met bewerkrechten | Tot 93 dagen (samen met fase 2) | Normaal verwijderde bestanden of mappen |
| Tweede-faseprullenbak | Siteverzamelingsbeheerder | Resterend deel van 93 dagen | Items geleegd uit eerste prullenbak |
| Bibliotheek herstellen (Restore) | Site-eigenaar / beheerder | Tot 30 dagen terug | Massa-verwijdering of ransomware-incident |
| Tenant-back-up / Purview | Tweedelijns / SharePoint Admin | Afhankelijk van organisatiebeleid | Items ouder dan 93 dagen of definitief gewist |

***

### Escalatie- en herstelsjabloon voor ticket

```text safe
Verzoek: Herstel verwijderde SharePoint-bestanden (tweede-faseprullenbak)
Site-URL / Teams-naam: [bijv. https://contoso.sharepoint.com/sites/Financien]
Bibliotheek en pad: [bijv. Gedeelde documenten/Jaarcijfers/2026]
Bestands- of mapnaam: [bijv. Begroting_Q3_definitief.xlsx]
Verwijderd op (circa): [datum en tijdstip]
Verwijderd door: [naam of onbekend]
Gecontroleerd in eerste-faseprullenbak: Ja, niet aanwezig
Actie servicedesk: [Hersteld uit tweede fase / Geescaleerd naar M365-beheer wegens rechten]
```

## Voorbeeld

```text output
SharePoint Prullenbak in de tweede fase - Herstelcontrole
Item:               Begroting_Q3_definitief.xlsx
Oorspronkelijke loc:/sites/Financien/Gedeelde documenten/Jaarcijfers/2026
Verwijderd op:      02-12-2026 14:18
Verwijderd door:    M. de Vries
Herstelstatus:      Voltooid zonder naamconflict
Versiegeschiedenis: 14 versies behouden
```

## Veelvoorkomende fouten

- **Zoeken in OneDrive in plaats van SharePoint:** Een bestand uit een Teams-kanaal staat in de bijbehorende SharePoint-site, niet in de persoonlijke OneDrive-prullenbak van de gebruiker.
- **Alleen een los bestand herstellen terwijl de bovenliggende map ook weg is:** Herstel bij voorkeur eerst de verwijderde map of controleer of SharePoint de onderliggende mapstructuur automatisch opnieuw aanmaakt.
- **Te lang wachten met escaleren:** Omdat de 93-dagengrens of een externe back-upretentie hard kan verlopen, moet een ontbrekend item direct worden doorgezet naar tweedelijnsbeheer.
- **Overschreven in plaats van verwijderd:** Is het bestand niet weg maar met foute inhoud opgeslagen, gebruik dan **Versiegeschiedenis** op het item en zet de juiste versie terug; die wordt dan de actuele versie.
- **Lokale sync-verwijdering vergeten:** Is het bestand via de OneDrive-synchronisatie op de pc verwijderd, kijk dan ook in de Windows-prullenbak van de gebruiker.
- **Retentiebeleid aanpassen om één herstel te forceren:** Wijzig geen beleid en verwijder het item niet opnieuw; escaleer naar Microsoft 365-beheer.

## Controle achteraf

- Open de oorspronkelijke SharePoint-map en bevestig dat het herstelde bestand zichtbaar en leesbaar is.
- Controleer via de drie puntjes -> **Versiegeschiedenis** of de verwachte laatste wijzigingen aanwezig zijn.
- Laat de eindgebruiker het bestand openen vanuit Teams of SharePoint en bevestigen dat de inhoud compleet is voordat je het ticket sluit.

---
id: servicedesk-teams-vergadering-opname-transcript-toegang
title: Toegang tot Teams-vergaderopnames en transcripten herstellen
category: servicedesk
subcategory: Microsoft 365
description: Los toegangsproblemen bij Microsoft Teams-vergaderopnamen en transcripten op door opslaglocatie, vergadertype en deelrechten systematisch te controleren.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Microsoft 365, Teams, OneDrive, SharePoint]
tags: [microsoft teams, vergaderopname, meeting recording, transcript, toegang geweigerd, access denied, onedrive, sharepoint, stream, rechten, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [microsoft-teams-audio-video-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-onedrive-opslagquotum-vol-opschonen-hulp, servicedesk-sharepoint-prullenbak-tweede-fase-herstel]
status: practice
errorcodes: []
source: Microsoft 365 en Windows Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikers melden regelmatig dat zij een opname of transcript van een Teams-vergadering niet kunnen openen, de melding **Toegang geweigerd** krijgen of het bestand nergens kunnen vinden. Met dit diagnosepad achterhaal je waar het bestand is opgeslagen en wie de rechten veilig kan aanpassen.

## Diagnosestappen

1. **Bepaal het type Teams-vergadering.** Vraag of de vergadering gepland was in een **Teams-kanaal** of als losse **agendavergadering** (privevergadering met genodigden). Dit bepaalt volledig waar het bestand staat.
2. **Achterhaal wie de opname daadwerkelijk heeft gestart.** Bij een niet-kanaalvergadering wordt de opname opgeslagen in de OneDrive-map `Opnamen` (`Recordings`) van de persoon die op **Opname starten** klikte, niet altijd de organisator.
3. **Controleer de rol van de gebruiker die geen toegang heeft.** Interne genodigden die vooraf op de uitnodiging stonden krijgen standaard leesrechten. Externe gasten, later doorgestuurde deelnemers en personen buiten het Teams-kanaal krijgen niet automatisch toegang.
4. **Controleer of de opname verlopen of verwijderd is.** Open de vergaderchat op het tabblad **Samenvatting** (`Recap`) of **Chat**. Staat er een melding dat de opname is verlopen, controleer dan de prullenbak van de eigenaar (OneDrive) of de SharePoint-site van het kanaal.
5. **Laat de eigenaar de deelrechten juist instellen.** De eigenaar (opnemer of kanaaleigenaar) opent de opname in OneDrive of SharePoint, klikt op **Delen** en geeft de gebruiker expliciet leesrechten (**Kan weergeven**). Geef geen bewerkrechten tenzij noodzakelijk.
6. **Controleer transcriptzichtbaarheid los van de video.** Transcripten worden opgeslagen in het bijbehorende vergaderobject en zijn vaak gekoppeld aan dezelfde opnamerechten. Als alleen een transcript ontbreekt, controleer dan of transcriptie was ingeschakeld of door beleid wordt geblokkeerd.

> [!VERIFIEER]
> Organisaties stellen via Teams-vergaderbeleid vaak een automatische vervaldatum in voor opnamen (bijvoorbeeld 60 of 120 dagen) en beperken extern delen met gasten. Controleer het geldende tenantbeleid voordat je extern delen adviseert.

### Opslaglocatie en rechten per vergadertype

| Vergadertype | Opslaglocatie opname | Standaard toegang | Oplossing bij ontbrekende toegang |
| --- | --- | --- | --- |
| Losse agendavergadering | OneDrive van persoon die opname startte (`Opnamen`) | Alleen oorspronkelijke interne genodigden | Eigenaar deelt bestand met leesrechten via OneDrive |
| Kanaalvergadering | SharePoint van het Team -> kanaalmap -> `Recordings` | Alle leden van dat Teams-kanaal | Gebruiker toevoegen aan team of bestand delen via SharePoint |
| Vergadering met externe gast | Zelfde als hierboven | Geen automatische toegang voor externe accounts | Alleen delen als extern deelbeleid dit toestaat |
| Opname verlopen | Prullenbak van eigenaar of SharePoint-site | Niemand totdat bestand hersteld is | Herstellen uit prullenbak en vervaldatum aanpassen |

***

### Ticketnotitie voor toegangsverzoek

```text safe
Melding: Geen toegang tot Teams-vergaderopname en transcript
Melder: [naam en e-mailadres gebruiker]
Vergadertitel en datum: [bijv. Projectoverleg Infrastructuur - 04-12-2026]
Type vergadering: [Losse vergadering / Kanaalvergadering]
Gestart door (eigenaar): [naam medewerker]
Oorzaak: [Gebruiker was niet oorspronkelijk uitgenodigd / Extern account / Vervallen]
Actie: Eigenaar geinstrueerd om bestand via OneDrive/SharePoint met leesrechten te delen
Resultaat: Gebruiker kan video en transcript weer openen in browser en Teams
```

## Voorbeeld

```text output
Diagnose Teams-opname
Vergadering:         Sprint Review Netwerkbeheer (04-12-2026)
Melding gebruiker:   "U hebt geen toegang tot deze opname"
Type:                Losse agendavergadering
Opname gestart door: J. Bakker (niet de organisator)
Locatie:             OneDrive van J. Bakker -> Mijn bestanden -> Opnamen
Actie:               J. Bakker deelt .mp4 met melder (Alleen weergeven)
Status na controle:  Video en transcript laden direct onder tabblad Samenvatting
```

## Veelvoorkomende fouten

- **Zoeken in de OneDrive van de organisator terwijl iemand anders opnam:** Controleer in de vergaderchat altijd het systeemtijdstempel waarop staat wie de opname heeft gestart.
- **Een brede deellink voor iedereen in de organisatie sturen:** Deel vertrouwelijke vergaderopnamen bij voorkeur met **Specifieke personen** in plaats van een open bedrijfslink.
- **Direct rechten forceren als beheerder zonder toestemming:** Een servicedeskmedewerker geeft geen toegang tot andermans persoonlijke OneDrive-opnamen zonder expliciet akkoord van de eigenaar of manager.

## Controle achteraf

- Laat de melder Microsoft Teams herladen of de link rechtstreeks in de browser openen en bevestigen dat beeld, geluid en transcript werken.
- Controleer dat de melder alleen leesrechten heeft als downloaden of bewerken niet gewenst is.
- Sluit het ticket af met een korte toelichting waarom de toegang ontbrak, zodat de eigenaar dit bij toekomstige vergaderingen voorkomt.

---
id: servicedesk-outlook-vertraagd-verzenden-regel-concept
title: Vertraagd verzenden in Outlook herstellen bij vastlopende concepten
category: servicedesk
subcategory: Microsoft 365
description: Verhelp problemen met vertraagd of gepland verzenden in klassieke Outlook, nieuwe Outlook en Outlook op het web zodat e-mails betrouwbaar vertrekken.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: beginner
tech: [Microsoft 365, Outlook, Windows 11]
tags: [outlook, vertraagd verzenden, delay delivery, schedule send, gepland verzenden, postvak uit, outbox, concepten, drafts, regels, microsoft 365, servicedesk]
wp: [B1-K1-W1, B1-K1-W2]
related: [email-outlook-problemen-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-teams-vergadering-opname-transcript-toegang]
status: practice
errorcodes: []
source: Microsoft 365 en Windows Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een medewerker een e-mail inplant met **Vertraagd verzenden** of een uitstelregel instelt, blijft het bericht soms hangen in **Postvak UIT** (`Outbox`) of **Concepten** (`Drafts`). Deze handleiding helpt je snel onderscheid te maken tussen klassieke Outlook (client-side) en nieuwe Outlook of OWA (server-side) en het probleem definitief op te lossen.

## Diagnosestappen

1. **Stel vast welke Outlook-versie de gebruiker gebruikt.** Klassieke Outlook op Windows 11 verwerkt **Bezorging uitstellen** lokaal op de pc; nieuwe Outlook en Outlook op het web (OWA) gebruiken **Verzenden plannen** rechtstreeks op Exchange Online.
2. **Controleer de map waar het bericht staat.** In klassieke Outlook hoort een uitgestelde mail *cursief* in **Postvak UIT** te staan. In nieuwe Outlook en OWA staat een geplande mail in **Concepten** met een duidelijk gepland verzendtijdstip.
3. **Controleer of klassieke Outlook open en online was op het verzendtijdstip.** In klassieke Outlook met Cached Exchange Mode wordt een vertraagd bericht pas verzonden wanneer Outlook daadwerkelijk openstaat en verbonden is. Was de laptop dichtgeklapt, dan vertrekt het bericht pas na heropenen.
4. **Herstel een vastgelopen bericht in Postvak UIT (klassieke Outlook).** Als de gebruiker het bericht in **Postvak UIT** heeft geopend om nog iets te lezen, verdwijnt vaak de cursieve opmaak en blijft de mail hangen. Open het bericht, controleer het tijdstip onder **Opties** -> **Bezorging uitstellen**, en klik opnieuw op **Verzenden**.
5. **Controleer persoonlijke regels voor vertraagd verzenden.** Sommige gebruikers hebben een regel ingesteld om elke e-mail 1 of 2 minuten uit te stellen. Open **Regels** -> **Regels en waarschuwingen beheren** en controleer of een clientregel conflicteert of uitgeschakeld staat.
6. **Controleer in nieuwe Outlook / OWA of de planning is geannuleerd.** Als een gepland concept in **Concepten** wordt bewerkt zonder opnieuw op **Verzenden plannen** te klikken, wordt het een gewoon concept en niet meer verzonden.
7. **Adviseer de juiste methode voor betrouwbaarheid.** Moet een e-mail gegarandeerd vertrekken terwijl de laptop uitstaat, laat de gebruiker dan **Verzenden plannen** gebruiken in nieuwe Outlook of Outlook op het web.

> [!VERIFIEER]
> Organisaties kunnen via Exchange-beleid of Outlook-uitrolbeleid bepalen of klassieke Outlook, nieuwe Outlook of beide zijn toegestaan. Controleer bij terugkerende verzendfouten ook of er geen transportregel of DLP-beleid op de tenant actief is.

### Verschil tussen klassieke Outlook en nieuwe Outlook / OWA

| Kenmerk | Klassieke Outlook (desktop) | Nieuwe Outlook / Outlook op het web |
| --- | --- | --- |
| Functienaam | Bezorging uitstellen (`Delay Delivery`) | Verzenden plannen (`Schedule send`) |
| Verwerking | Lokaal via Outlook-client (client-side) | Op Exchange Online-server (server-side) |
| Map tijdens wachten | `Postvak UIT` (cursieve weergave) | `Concepten` (met planningslabel) |
| Pc mag uitstaan? | Nee, Outlook moet open en verbonden zijn | Ja, server verzendt op geplande tijd |

***

### Ticketnotitie voor servicedesk

```text safe
Melding: Geplande e-mail in Outlook niet verzonden op ingestelde tijd
Gebruiker: [naam gebruiker]
Client: [Klassieke Outlook / Nieuwe Outlook / OWA]
Bevinding: Bericht stond niet-cursief in Postvak UIT nadat gebruiker het opnieuw opende; laptop stond bovendien in slaapstand op geplande tijd
Oplossing:
- Bericht in Postvak UIT geopend, uitsteltijd bijgewerkt en opnieuw verzonden
- Gebruiker uitgelegd dat klassieke Outlook open moet staan voor Bezorging uitstellen
- Voor tijdskritische mails OWA / Nieuwe Outlook (Verzenden plannen) geadviseerd
Status: Testmail met 2 minuten vertraging succesvol verzonden
```

## Voorbeeld

```text output
Outlook verzendtest (gepland verzenden)
Client:            Nieuwe Outlook voor Windows (server-side)
Testbericht:       "Test gepland verzenden servicedesk"
Ingestelde tijd:   10:15
Status om 10:13:   Aanwezig in map Concepten (Gepland voor 10:15)
Actie test:        Outlook-venster afgesloten om 10:14
Status om 10:16:   Verplaatst naar Verzonden items; ontvangen door testadres
```

## Veelvoorkomende fouten

- **Bericht in Postvak UIT openen en met het kruisje sluiten:** Daarmee annuleer je onbedoeld de verzendstatus in klassieke Outlook. Klik daarna altijd opnieuw op **Verzenden**.
- **Clientregel verwarren met serverregel:** Een uitstelregel werkt in klassieke Outlook alleen op de pc waar Outlook actief is, niet op de telefoon of via webmail.
- **Tijdzone-instelling negeren:** Als een gebruiker in Outlook op het web een verkeerde tijdzone heeft ingesteld, vertrekt de geplande e-mail uren te vroeg of te laat.

## Controle achteraf

- Plan samen met de gebruiker een testmail aan het eigen e-mailadres met 2 minuten vertraging en controleer of deze daadwerkelijk in **Verzonden items** en **Postvak IN** verschijnt.
- Controleer of **Postvak UIT** leeg is en er geen foutmeldingen onder in de statusbalk van Outlook staan.
- Bevestig dat de gebruiker weet wanneer klassieke Outlook open moet blijven en wanneer OWA of nieuwe Outlook de betere keuze is.

---
id: servicedesk-windows-hello-vingerafdruk-na-update-herstel
title: Windows Hello-vingerafdruk herstellen na een Windows-update
category: servicedesk
subcategory: Werkplekondersteuning
description: Diagnoseer en herstel een niet-werkende Windows Hello-vingerafdruksensor op Windows 11 na een kwaliteits- of onderdelenupdate.
kind: troubleshooting
platform: Microsoft 365 / Windows 11
difficulty: gemiddeld
tech: [Windows 11, Microsoft 365]
tags: [windows hello, vingerafdruk, fingerprint, biometrie, windows 11, windows update, stuurprogramma, driver, apparaatbeheer, wbiosrvc, servicedesk]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, email-outlook-problemen-diagnosepad, servicedesk-outlook-vertraagd-verzenden-regel-concept]
status: practice
errorcodes: []
source: Microsoft 365 en Windows Supportdocumentatie | https://support.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een Windows 11-update melden gebruikers soms dat de vingerafdruksensor niet meer reageert of dat de melding **Deze optie is momenteel niet beschikbaar** verschijnt bij Windows Hello. Met dit stappenplan herstel je de biometrische aanmelding veilig en bepaal je wanneer escalatie wegens beheerrechten of hardwaredefect nodig is.

## Diagnosestappen

1. **Bevestig eerst dat de gebruiker kan inloggen met pincode of wachtwoord.** Windows Hello-vingerafdruk is gekoppeld aan de Windows Hello-pincode. Werkt ook de pincode niet, los dan eerst de aanmelding of accountstatus op.
2. **Controleer het apparaat in Apparaatbeheer.** Open **Apparaatbeheer** (`devmgmt.msc`) en vouw **Biometrische apparaten** uit. Let op een geel uitroepteken, een uitgeschakeld icoon of het volledig ontbreken van de sensor (kijk dan ook onder **Onbekende apparaten** of schakel **Verborgen apparaten weergeven** in).
3. **Controleer de Windows Biometric Service.** Open **Services** (`services.msc`) of controleer via PowerShell of `WbioSrvc` actief is. Start de service opnieuw als deze gestopt is en test de sensor direct.
4. **Voer een volledige herstart en drivercontrole uit.** Voer een echte **Opnieuw opstarten** uit (niet alleen afsluiten met Snel opstarten). Installeer daarna via **Windows Update** -> **Geavanceerde opties** -> **Optionele updates** of via de OEM-updatetool het meest recente biometrische stuurprogramma, of gebruik **Vorig stuurprogramma** als een nieuwe driver de fout veroorzaakte.
5. **Verwijder en registreer de vingerafdruk opnieuw.** Ga naar **Instellingen** -> **Accounts** -> **Aanmeldingsopties** -> **Vingerafdrukherkenning (Windows Hello)**. Klik op **Verwijderen**, herstart eventueel, en stel de vingerafdruk opnieuw in met de pincode ter bevestiging.
6. **Controleer energiebeheer en TPM-status bij terugkerend uitvalgedrag.** Schakel bij eigenschappen van het biometrische apparaat (indien zichtbaar) op het tabblad **Energiebeheer** de optie uit dat Windows het apparaat mag uitschakelen om energie te besparen. Controleer bij aanhoudende fouten of de TPM-chip actief is via `tpm.msc`.
7. **Escaleer bij beleidsblokkade of ontbrekende hardware.** Staat er **Sommige van deze instellingen worden beheerd door uw organisatie**, of blijft de sensor na driverherstel onzichtbaar in Apparaatbeheer en BIOS/UEFI, escaleer dan naar werkplekbeheer (Intune/GPO) of hardware-ondersteuning.

> [!VERIFIEER]
> In beheerde bedrijfsomgevingen kunnen Intune- of GPO-instellingen (zoals Windows Hello for Business en Enhanced Sign-in Security) het wijzigen van biometrie of stuurprogramma's beperken. Controleer of je over lokale beheerrechten of een goedgekeurd beheeraccount beschikt voordat je drivers aanpast.

### Symptomen en bijbehorende eerstelijnsactie

| Symptoom | Waarschijnlijke oorzaak | Eerstelijnsactie |
| --- | --- | --- |
| Geel uitroepteken bij biometrisch apparaat | Defecte of verouderde driver na update | Driver bijwerken via OEM/Windows Update of terugdraaien |
| Melding "Momenteel niet beschikbaar" | Gestopte `WbioSrvc` of beschadigde biometrische data | Service herstarten en vingerafdruk opnieuw registreren |
| Optie grijs met organisatiemelding | Intune- of GPO-beleid blokkeert biometrie | Niet omzeilen; ticket escaleren naar werkplekbeheer |
| Sensor werkt na slaapstand niet meer | Energiebeheer schakelt USB/sensor uit | Energiebeheeroptie uitschakelen en herstarten |
| Sensor ontbreekt volledig in Apparaatbeheer | Firmware- of hardwarestoring | BIOS/UEFI-status laten controleren en hardware-ticket aanmaken |

***

### Ticketnotitie voor herstel of escalatie

```text safe
Melding: Windows Hello-vingerafdruk werkt niet na Windows 11-update
Werkplek / Asset-ID: [bijv. LT-2026-0412]
OS-versie en recente update: [bijv. Windows 11 24H2, KB-update van gisteren]
Bevinding Apparaatbeheer: [Biometrisch apparaat aanwezig met uitroepteken / ontbreekt]
Status WbioSrvc: [Actief / Herstart]
Uitgevoerde acties:
- OEM-stuurprogramma voor vingerafdruksensor opnieuw geinstalleerd
- Laptop volledig opnieuw opgestart
- Vingerafdruk verwijderd en opnieuw geregistreerd door gebruiker
Resultaat: [Opgelost / Geescaleerd naar tweedelijns werkplekbeheer]
```

## Voorbeeld

```text output
Controle Windows Biometric Service en apparaatstatus (PowerShell)
PS C:\> Get-Service WbioSrvc | Select-Object Name, Status, StartType

Name     Status  StartType
----     ------  ---------
WbioSrvc Running Automatic

PS C:\> Get-PnpDevice -Class Biometric | Select-Object FriendlyName, Status

FriendlyName                      Status
------------                      ------
Synaptics WBDI - SGX              OK
```

## Veelvoorkomende fouten

- **Alleen kiezen voor Afsluiten in plaats van Opnieuw opstarten:** Door Snel opstarten in Windows 11 wordt de kernelstatus niet volledig ververst, waardoor een stuurprogrammaherstel niet actief wordt.
- **De hele Windows Hello-pincode verwijderen terwijl alleen de vingerafdruk hapert:** Verwijder eerst uitsluitend de geregistreerde vingerafdruk om onnodige herconfiguratie van Windows Hello for Business te voorkomen.
- **Stuurprogramma's van onbekende websites downloaden:** Gebruik uitsluitend Windows Update of het goedgekeurde OEM-beheerpakket van de fabrikant (zoals Dell, HP of Lenovo).

## Controle achteraf

- Vergrendel het scherm met `Win + L` en laat de gebruiker twee keer achtereen ontgrendelen met de geregistreerde vingerafdruk.
- Zet de laptop kort in slaapstand, wek het systeem en bevestig dat de sensor daarna nog steeds direct reageert.
- Controleer in **Apparaatbeheer** dat het biometrische apparaat de status normaal werkend heeft zonder foutcodes.
