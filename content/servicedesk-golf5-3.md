---
id: servicedesk-topdesk-koppelen-assets-bij-storing-waarom
title: Assets koppelen aan meldingen in TOPdesk en waarom dit verplicht is
category: servicedesk
subcategory: TOPdesk Assetmanagement
description: Legt uit waarom en hoe je configuratie-items (assets) zoals laptops, printers en servers koppelt aan incidentmeldingen in TOPdesk.
kind: concept
platform: TOPdesk SaaS
difficulty: beginner
tech: [TOPdesk, Asset Management, CMDB, ITIL]
tags: [topdesk, asset management, cmdb, ci koppelen, object koppelen, incidentbeheer, storing, hardware, serienummer, trendanalyse, servicedesk, itil]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, itil-incident-probleem-wijziging, servicedesk-topdesk-bulkacties-massaal-afmelden-storing, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Asset Management Documentatie | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze werkwijze bij elke hardware-, werkplek-, netwerk- of applicatiestoring in TOPdesk. Door het juiste configuratie-item (asset) aan een incidentkaart te koppelen, bouw je een betrouwbare storingshistorie op, herken je terugkerende problemen sneller en ziet de tweedelijns behandelaar direct op welk systeem de storing speelt.

## Waarom assets koppelen aan elke storing

Een melding zonder gekoppeld asset is losse tekst die later nauwelijks te analyseren is. In een ingerichte CMDB verbindt het asset de melder, de locatie, de garantiegegevens en onderliggende infrastructuur zoals switches of servers.

| Reden | Direct voordeel voor de servicedesk | Praktijkvoorbeeld |
| :--- | :--- | :--- |
| Storingshistorie | Je ziet eerdere meldingen op hetzelfde apparaat direct terug | Laptop `WKS-042` had binnen 30 dagen drie keer een BSOD |
| Impactanalyse | Via assetrelaties zie je welke diensten afhankelijk zijn | Switch `SW-V2-03` valt uit en raakt 24 werkplekken en `PRN-V2-01` |
| Problem Management | Trendrapportages tonen defecte hardwarebatches aan | Twaalf meldingen op hetzelfde type dockingstation leiden tot een probleemkaart |
| Garantie en levensduur | Direct inzicht in aankoopdatum, leverancier en SLA | Defecte SSD op een werkplek binnen 3 jaar fabrieksgarantie |
| Snellere overdracht | Tweedelijn hoeft niet opnieuw om hostnaam of IP-adres te vragen | Behandelaar ziet direct `SRV-01` (`10.20.10.5`) op de kaart staan |

## Werkwijze en systeemgegevens opvragen

Vraag of achterhaal eerst de exacte identificatie van het apparaat voordat je een asset kiest. Op een Windows-werkplek haal je hostnaam, serienummer en IPv4-adres snel op met PowerShell:

```powershell safe
Get-CimInstance Win32_BIOS | Select-Object PSComputerName, SerialNumber
Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*'} | Select-Object InterfaceAlias, IPAddress
```

Koppel daarna het asset op de TOPdesk-incidentkaart volgens deze vaste stappen:

```text safe
1. Open de incidentkaart en ga naar het veld Object / Asset.
2. Zoek op Asset-ID (bijv. LAP-0042), hostnaam (WKS-042) of serienummer.
3. Controleer of de gekoppelde gebruiker en vestiging overeenkomen met de melder.
4. Klik op de knop Grafisch overzicht / Relaties om te zien of een bovenliggend asset (bijv. SRV-01 of SW-V2-03) ook storingen heeft.
5. Staat het apparaat niet in de CMDB? Registreer de gegevens tijdelijk in het actieveld en meld dit bij Configuratiebeheer.
```

> [!VERIFIEER] De veldnaam verschilt per TOPdesk-inrichting: nieuwere omgevingen gebruiken de module Asset Management (veld `Asset` met meerdere koppelbare kaarten), terwijl oudere inrichtingen het enkelvoudige veld `Object` uit Configuratiebeheer tonen.

## Voorbeeld

Een gebruiker meldt dat de gedeelde netwerkschijf niet bereikbaar is. Via de werkplek en het relatiediagram in TOPdesk blijkt dat niet de laptop, maar de bestandsserver de bron is:

```text output
Meldingnummer : M2612-0142
Melder        : J. Bakker (j.bakker@contoso.local)
Werkplek      : WKS-042.contoso.local (10.20.10.45) | Serienummer: SN-88412-NL
Gekoppeld CI  : LAP-0042 (Werkplek) + SRV-01 (Bestandsserver, 10.20.10.5)
Relatiecheck  : SRV-01 heeft 4 open meldingen in de afgelopen 15 minuten
Conclusie     : Koppel melding aan hoofdstoring SRV-01 en escaleer naar Systeembeheer
```

## Veelvoorkomende fouten

- Het assetveld leeg laten bij drukte, waardoor rapportages over defecte werkplekken of printers onbetrouwbaar worden.
- Een algemeen verzamelobject zoals `Overige hardware` kiezen terwijl het exacte serienummer of de hostnaam wel te achterhalen is.
- Alleen de laptop koppelen bij een netwerk- of serverstoring, waardoor een bredere storing op `SRV-01` onzichtbaar blijft.
- Een verouderd of afgevoerd asset met dezelfde gebruikersnaam koppelen zonder de status (`In gebruik` versus `Afgevoerd`) te controleren.

## Controle achteraf

Open na het opslaan van de incidentkaart de gekoppelde assetkaart in TOPdesk en controleer of het meldingnummer zichtbaar is onder het tabblad `Meldingen` en of de assetstatus op `In gebruik` staat.
---
id: servicedesk-topdesk-bulkacties-massaal-afmelden-storing
title: Bulkacties in TOPdesk gebruiken bij grote storingen
category: servicedesk
subcategory: TOPdesk Incidentbeheer
description: Beschrijft hoe je bij een grote storing meerdere gekoppelde incidenten via een hoofdmaatregel of bulkactie in TOPdesk veilig en in een keer afmeldt.
kind: procedure
platform: TOPdesk SaaS
difficulty: gemiddeld
tech: [TOPdesk, Incident Management, Major Incident, ITSM]
tags: [topdesk, bulkactie, massaal afmelden, grote storing, major incident, hoofdmaatregel, deelmelding, selectie bewerken, incidentbeheer, communicatie, servicedesk, sluiten]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [servicedesk-topdesk-koppelen-assets-bij-storing-waarom, servicedesk-topdesk-automatische-acties-notificaties-begrijpen, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken]
status: practice
errorcodes: []
source: TOPdesk Incident Management Handleiding | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik bulkacties of het hoofd- en deelmeldingmechanisme wanneer een centrale storing (zoals een uitgevallen mailserver, VPN-gateway of netwerkswitch) tientallen losse meldingen veroorzaakt. Hiermee voorkom je handmatig kopieerwerk en informeer je alle getroffen gebruikers tegelijk met een eenduidige oplossingstekst.

## Hoofdmaatregel kiezen of een selectie in bulk bewerken

Kies de juiste methode op basis van hoe de meldingen zijn geregistreerd. Een foutieve bulkactie op een te ruime selectie is in TOPdesk niet zomaar ongedaan te maken.

| Methode | Wanneer gebruiken | Voordeel | Belangrijk aandachtspunt |
| :--- | :--- | :--- | :--- |
| Hoofd- en deelmelding | Bij een erkende grote storing met een centrale hoofdmelding | Gekoppelde meldingen erven status, actie en afmelding automatisch | Alle getroffen meldingen moeten eerst als deelmelding gekoppeld zijn |
| Selectie bewerken (bulkactie) | Losse meldingen zonder hoofdmelding die dezelfde oorzaak delen | Snel bijwerken van behandelaarsgroep, categorie, status of actieveld | Controleer altijd het exacte aantal geselecteerde kaarten voor uitvoering |
| Handmatig per melding | Als een gebruiker naast de grote storing nog een tweede, los probleem meldde | Voorkomt dat een onopgeloste bijvraag per ongeluk wordt gesloten | Kost meer tijd maar voorkomt heropeningen en ontevreden melders |

## Stappenplan veilig massaal afmelden

Voer de massale afmelding pas uit nadat systeembeheer heeft bevestigd dat de dienst weer stabiel draait en een steekproef bij een eindgebruiker positief is getest.

```text change
1. Maak een selectie in Incidentbeheer met strikte filters:
   - Status = Openstaand / In behandeling
   - Gekoppeld asset = SRV-01 (of Hoofdmaatregel = M2612-0300)
   - Aanmaakdatum binnen het storingsvenster
2. Controleer elke regel vluchtig op afwijkende korte omschrijvingen en deselecteer meldingen met extra vragen.
3. Kies bij een hoofdmelding voor de knop Deelmeldingen afmelden, of kies in de selectielijst voor Meer -> Selectie bewerken.
4. Vul de sluitingscode, status (Afgemeld) en een heldere, voor de melder zichtbare oplossingstekst in.
5. Vink aan of de actie zichtbaar moet zijn voor de melder (en dus een notificatiemail triggert) en bevestig de actie.
```

Gebruik onderstaand sjabloon voor de afmeldtekst zodat melders weten wat er speelde en wat ze zelf moeten doen:

```text safe
Beste collega,

De storing met de bestandsserver (SRV-01) is opgelost sinds 11:15 uur. De onderliggende netwerkverbinding is hersteld en getest.
Mocht de gedeelde schijf bij jou nog niet direct zichtbaar zijn, start je laptop dan eenmalig opnieuw op.

Ervaar je daarna nog problemen? Reageer dan op dit bericht of bel de IT-Servicedesk, dan openen wij de melding direct opnieuw.

Met vriendelijke groet,
IT-Servicedesk Contoso
```

> [!VERIFIEER] De actie `Selectie bewerken` vereist expliciete machtigingen binnen de behandelaarsrol in TOPdesk. In sommige omgevingen mogen alleen tweedelijns behandelaars of senior servicedeskmedewerkers bulkafmeldingen uitvoeren.

## Voorbeeld

Na een korte uitval van bestandsserver `SRV-01` (`contoso.local`, `10.20.10.5`) worden 18 gekoppelde deelmeldingen via hoofdmaatregel `M2612-0300` afgemeld. Een negentiende melding bevatte ook een printerprobleem en is vooraf losgekoppeld.

```text output
Hoofdmaatregel  : M2612-0300 (Bestandsserver SRV-01 onbereikbaar)
Geselecteerd    : 18 deelmeldingen (M2612-0301 t/m M2612-0318)
Uitgesloten     : 1 melding (M2612-0319 - bevat ook storing op PRN-BG-02)
Uitgevoerde actie: Status -> Afgemeld | Oplossing -> Netwerkadapter SRV-01 hersteld
Notificaties    : 18 e-mails in wachtrij geplaatst voor melders (@contoso.local)
Resultaat       : 18/18 kaarten succesvol bijgewerkt om 11:22
```

## Veelvoorkomende fouten

- Een bulkactie uitvoeren zonder eerst het filter en het aantal geselecteerde kaarten te controleren, waardoor ongerelateerde open meldingen worden gesloten.
- Meldingen met een dubbele vraag (bijvoorbeeld storing plus wachtwoordreset) mee afmelden zonder ze eerst uit de selectie te halen.
- De afmeldtekst op `Onzichtbaar voor melder` laten staan, zodat tientallen gebruikers niet horen dat de storing voorbij is en opnieuw gaan bellen.
- Een technische jargonmelding zonder herstelinstructie versturen, waardoor gebruikers niet weten dat ze Outlook of hun werkplek even moeten herstarten.

## Controle achteraf

Ververs de selectie in TOPdesk en controleer of het aantal openstaande deelmeldingen op `0` staat, of de uitgesloten meldingen nog op `In behandeling` staan en of er bij een steekproefkaart een verzonden e-mailnotificatie in het logboek staat.
---
id: servicedesk-topdesk-automatische-acties-notificaties-begrijpen
title: Automatische acties en e-mailnotificaties in TOPdesk begrijpen
category: servicedesk
subcategory: TOPdesk Automatisering
description: Legt uit hoe gebeurtenissen, actiereeksen en e-mailnotificaties in TOPdesk werken zodat je onbedoelde mails naar melders of behandelaars voorkomt.
kind: reference
platform: TOPdesk SaaS
difficulty: gemiddeld
tech: [TOPdesk, Actiereeksen, SMTP, ITSM Automatisering]
tags: [topdesk, automatische acties, gebeurtenissen, actiereeks, notificaties, e-mail, triggers, onzichtbaar voor melder, statuswijziging, escalatie, servicedesk, mailimport]
wp: [B1-K2-W1, B1-K3-W1, P2-K2-W1]
related: [servicedesk-topdesk-bulkacties-massaal-afmelden-storing, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-overdracht-naar-facilitaire-dienst-hr, topdesk-meldingen-registreren-eerste-tweedelijn]
status: general
errorcodes: []
source: TOPdesk Actiereeksen en Gebeurtenissen Documentatie | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit naslagwerk om te begrijpen wanneer TOPdesk automatisch e-mails verstuurt, velden aanpast of externe koppelingen aanroept. Zo voorkom je dat interne notities per ongeluk naar een eindgebruiker gaan of dat een verkeerde statuskeuze onnodige escalatiemails veroorzaakt.

## Hoe gebeurtenissen en acties samenwerken

Automatisering in TOPdesk bestaat uit twee losse bouwstenen: een gebeurtenis (de trigger met voorwaarden) en een gekoppelde actie (zoals een e-mailactie of een HTTP-actiereeks). Zodra je een kaart opslaat, controleert TOPdesk alle actieve gebeurtenissen tegen de gewijzigde velden.

| Gebeurtenis (Trigger) | Typische voorwaarde | Automatische actie | Risico bij onoplettend gebruik |
| :--- | :--- | :--- | :--- |
| Melding aangemaakt | Aanmeldmethode is Selfserviceportaal of Mail | Bevestigingsmail met meldingnummer naar melder | Dubbele mail als je een mailmelding handmatig opnieuw aanmaakt |
| Actieveld bijgewerkt | Vinkje `Zichtbaar voor melder` staat aan | Update-mail met nieuwste reactie naar melder | Interne opmerkingen of gevoelige info lekken naar de gebruiker |
| Behandelaarsgroep gewijzigd | Groep wijzigt naar bijv. `Systeembeheer` | Notificatie naar groepsmailbox of Teams-kanaal | Ping-pong tussen groepen veroorzaakt mailspam |
| Status naar `Afgemeld` | Afmeldingsdatum is gevuld | Oplossingsmail en optioneel klanttevredenheidsonderzoek | Melder krijgt oplossingsmail terwijl het probleem nog niet klaar is |
| Streefdatum bijna bereikt | Tijdgebaseerde gebeurtenis (bijv. 2 uur voor SLA) | Herinnering naar behandelaar of teamleider | Vervuilde escalatielijst als status `Wacht op gebruiker` ontbreekt |

## Opbouw van een e-mailactie en sjabloonvariabelen

Een e-mailactie gebruikt dynamische veldverwijzingen zodat een sjabloon automatisch gevuld wordt met gegevens van de kaart. Onderstaand voorbeeld toont hoe een standaard notificatiesjabloon in TOPdesk is opgebouwd:

```text safe
Onderwerp : Update melding [${naam}] - ${korteomschrijving}
Aan       : ${aanmelder.email}
Voorwaarde: Actieveld gewijzigd EN Zichtbaar voor melder = Waar

Inhoud:
Beste ${aanmelder.voornaam},

Er is een nieuwe reactie geplaatst op jouw melding ${naam}:
${laatste_zichtbare_actie}

Status van je melding: ${status}
Je kunt reageren door op deze e-mail te antwoorden (laat het meldingnummer in het onderwerp staan).
```

Let bij het werken op een kaart altijd op drie controlepunten voordat je op `Opslaan` klikt:

```text safe
1. Zichtbaarheid: Zet het oog-icoon (Zichtbaar voor melder) UIT voor interne overdrachten, wachtwoorden of logbestanden.
2. Statuskeuze  : Kies pas voor Wacht op gebruiker als je daadwerkelijk een vraag in een zichtbare reactie hebt gesteld.
3. Opslaan      : Sla niet tien keer tussentijds een halve zichtbare tekst op; elke opslagactie kan een aparte e-mail triggeren.
```

> [!VERIFIEER] Exacte sjabloonvariabelen (zoals FreeMarker-tags) en het onderscheid tussen klassieke e-mailacties en moderne actiereeksen verschillen per TOPdesk-versie en lokale taalinstelling. Controleer de actieve gebeurtenissen bij twijfel met de TOPdesk-applicatiebeheerder.

## Voorbeeld

Een behandelaar onderzoekt een DNS-probleem op `SRV-01` (`contoso.local`, `10.20.10.5`), plaatst eerst een interne bevinding en stuurt daarna pas een nette update naar de melder:

```text output
Kaartnummer : M2612-0411 (Kan intranet.contoso.local niet openen)
10:04       : Actie opgeslagen | Zichtbaar: NEE | Tekst: "Forwarder op SRV-01 (10.20.10.5) gecontroleerd"
              -> Gebeurtenis: Geen e-mail verzonden (interne notitie)
10:12       : Status gewijzigd -> Wacht op gebruiker | Zichtbaar: JA
              -> Gebeurtenis: "Update naar melder" geactiveerd
              -> E-mail verzonden naar p.jansen@contoso.local (SMTP 250 OK)
```

## Veelvoorkomende fouten

- Een interne overdrachtstekst met het vinkje `Zichtbaar voor melder` opslaan, waardoor de eindgebruiker interne opmerkingen of frustraties meeleest.
- Meerdere keren achter elkaar op `Opslaan` klikken tijdens het typen van een reactie, waardoor de melder drie losse e-mails ontvangt.
- Een melding via e-mail beantwoorden buiten TOPdesk om, waardoor de mailimport het antwoord niet koppelt en automatische SLA-timers blijven doorlopen.
- Het meldingnummer `[M2612-xxxx]` uit het onderwerp verwijderen bij handmatig mailen, waardoor het antwoord van de gebruiker een dubbele nieuwe melding aanmaakt.

## Controle achteraf

Open na het opslaan het tabblad `Acties` of `E-mails / Communicatie` (of het logboek onderaan de kaart) en controleer of de juiste notificatie wel of juist niet is verzonden, met de juiste ontvanger en zichtbaarheid.
---
id: servicedesk-topdesk-overdracht-naar-facilitaire-dienst-hr
title: Meldingen correct overdragen naar Facilitaire Dienst of HR in TOPdesk
category: servicedesk
subcategory: TOPdesk Enterprise Service Management
description: Beschrijft hoe de IT-servicedesk meldingen via Enterprise Service Management in TOPdesk zorgvuldig en AVG-proof overdraagt aan Facilitaire Dienst of HR.
kind: procedure
platform: TOPdesk SaaS
difficulty: beginner
tech: [TOPdesk, ESM, AVG, Incident Management]
tags: [topdesk, esm, enterprise service management, overdracht, facilitaire dienst, hr, personeelszaken, behandelaarsgroep, privacy, avg, gedeelde melding, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [oplossing-documenteren-escaleren, topdesk-meldingen-registreren-eerste-tweedelijn, servicedesk-topdesk-automatische-acties-notificaties-begrijpen, sla-kpi-afspraken]
status: practice
errorcodes: []
source: TOPdesk Enterprise Service Management Gids | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een melding bij de IT-servicedesk binnenkomt die geheel of gedeeltelijk door de Facilitaire Dienst (FD) of Human Resources (HR) moet worden afgehandeld. Binnen Enterprise Service Management (ESM) werken meerdere afdelingen in een gedeelde TOPdesk-omgeving, maar elke afdeling heeft eigen categorieen, SLA-afspraken en privacyregels.

## Volledig overdragen of splitsen in een deelmelding

Niet elke melding mag je simpelweg doorzetten naar een andere behandelaarsgroep. Kijk eerst of IT zelf nog een taak heeft op de oorspronkelijke aanvraag.

| Situatie | IT blijft eigenaar? | Juiste aanpak in TOPdesk | Praktijkvoorbeeld |
| :--- | :--- | :--- | :--- |
| Puur facilitair probleem | Nee | Categorie, subcategorie en behandelaarsgroep wijzigen naar FD | Defecte bureauverlichting of kapotte wandcontactdoos |
| Puur HR-verzoek | Nee | Direct overdragen naar HR-groep en zichtbaarheid controleren | Vraag over verlofsaldo of wijziging arbeidscontract |
| Gecombineerde aanvraag | Ja (deeltaak) | Deelmelding of wijzigingsactiviteit aanmaken voor FD of HR | Nieuwe medewerker heeft zowel laptop (IT) als toegangspas (FD) nodig |
| Gevoelige persoonsgegevens | Nee | Nooit extra persoonsgegevens overtypen; direct doorzetten naar beveiligde HR-groep | Ziekmelding of adreswijziging per ongeluk naar IT gemaild |

## Werkwijze en sjabloon voor warme overdracht

Pas altijd zowel de `Categorie` als de `Behandelaarsgroep` aan. Als je alleen de behandelaarsgroep wijzigt terwijl de categorie op `IT - Werkplek` blijft staan, worden de KPI-rapportages van beide afdelingen vervuild.

```text safe
Checklist overdracht naar FD of HR:
1. Controleer of er nog een IT-onderdeel overblijft; maak anders een gekoppelde deelmelding aan.
2. Pas Categorie en Subcategorie aan naar de ontvangende afdeling (bijv. Facilitair -> Gebouw en Elektra).
3. Wijzig de Behandelaarsgroep (bijv. Facilitaire Dienst of HR-Administratie) en maak het veld Behandelaar leeg.
4. Controleer of het gekoppelde asset of de locatie (gebouw, verdieping, kamer) klopt.
5. Plaats een korte interne notitie met wat IT al heeft gecontroleerd en informeer de melder met een korte zichtbare update.
```

Gebruik dit korte sjabloon voor de interne overdrachtsnotitie (zet zichtbaarheid voor melder uit):

```text safe
Interne overdracht IT-Servicedesk -> Facilitaire Dienst:
- Locatie       : Hoofdkantoor, verdieping 2, ruimte 2.14 (werkplek WKS-118)
- IT-controle   : Netwerkpoort en laptop getest op andere wandcontactdoos; laptop werkt normaal.
- Bevinding     : Wandcontactdoos op werkplek 2.14 levert geen spanning.
- Gevraagde actie: Stroomvoorziening controleren en herstellen.
```

> [!VERIFIEER] In veel organisaties zijn HR-meldingen streng afgeschermd vanwege de AVG (domeinscheiding in TOPdesk). Zodra je een kaart overdraagt naar de groep `HR-Administratie`, verdwijnt de kaart mogelijk direct uit jouw zicht en kun je hem niet meer openen of corrigeren.

## Voorbeeld

Een medewerker meldt dat haar nieuwe werkplek niet opstart en dat haar naam verkeerd in het systeem staat. IT lost de laptop op, zet de stroomstoring door naar Facilitaire Dienst via een deelmelding en draagt de naamcorrectie over aan HR:

```text output
Hoofdmelding  : M2612-0520 | Melder: s.devries@contoso.local | Werkplek: WKS-118 (10.20.10.118)
IT-actie      : Laptop getest en aangemeld op domein contoso.local (ok)
Deelmelding 1 : M2612-0520-01 -> Groep: Facilitaire Dienst | Categorie: Elektra | Ruimte: 2.14
Deelmelding 2 : M2612-0520-02 -> Groep: HR-Administratie | Categorie: Persoonsgegevens
Privacycheck  : Geen BSN of geboortedatum in actieveld vermeld; kaart afgeschermd na opslaan
```

## Veelvoorkomende fouten

- Alleen de behandelaarsgroep veranderen zonder de categorie en subcategorie aan te passen, waardoor een facilitaire melding in de IT-rapportage blijft meetellen.
- Een specifieke behandelaar invullen in plaats van alleen de behandelaarsgroep, waardoor de melding stil blijft liggen als die collega afwezig is.
- Bijzondere persoonsgegevens (zoals medische redenen, BSN of salarisinfo) overnemen in een openbare notitie of in de korte omschrijving van de kaart.
- De gebruiker niet laten weten dat de melding is overgedragen, waardoor deze de IT-servicedesk blijft nabellen voor de status.

## Controle achteraf

Controleer na het opslaan of de melding niet meer in de eigen IT-wachtrij staat (of bij een gedeelde aanvraag: of de deelmelding zichtbaar is gekoppeld) en of de melder een heldere terugkoppeling over de overdracht heeft ontvangen.
---
id: servicedesk-topdesk-dashboard-kpi-oplospercentage-lezen
title: TOPdesk-dashboards en KPI-cijfers zoals oplospercentage lezen
category: servicedesk
subcategory: TOPdesk Rapportage en KPI
description: Legt uit hoe je TOPdesk-dashboards en servicedesk-KPI-metingen zoals het eerstlijns oplospercentage en SLA-naleving correct interpreteert en controleert.
kind: reference
platform: TOPdesk SaaS
difficulty: gemiddeld
tech: [TOPdesk, KPI Rapportage, SLA, ITIL]
tags: [topdesk, dashboard, kpi, oplospercentage, fcr, first call resolution, sla naleving, doorlooptijd, rapportage, selecties, servicedesk, kwaliteitsbewaking]
wp: [B1-K2-W2, B1-K3-W1, P2-K2-W2]
related: [sla-kpi-afspraken, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-koppelen-assets-bij-storing-waarom, kennisartikel-schrijven-kb]
status: general
errorcodes: []
source: TOPdesk Rapportages en Dashboards Documentatie | https://www.topdesk.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze handleiding om dagelijks of wekelijks de cijfers op het TOPdesk-dashboard te lezen tijdens een dagstart, teamoverleg of stage-evaluatie. Zo zie je direct waar knelpunten zitten en voorkom je verkeerde conclusies door vervuilde filters of onvolledige registraties.

## Belangrijkste KPI-metingen op het TOPdesk-dashboard

Een dashboard toont stuurinformatie in grafieken en tellers (KPI-widgets). Beoordeel een cijfer nooit los, maar altijd in samenhang met het totale meldingvolume en eventuele grote storingen.

| KPI-meting | Betekenis of berekening | Gebruikelijke richtwaarde | Waarop letten bij interpretatie |
| :--- | :--- | :--- | :--- |
| Eerstlijns oplospercentage (FCR) | Percentage incidenten dat volledig door de 1e lijn is afgemeld zonder escalatie | 70% tot 80% | Kunstmatig hoog als complexe meldingen te lang op 1e lijn blijven hangen |
| SLA-naleving | Percentage meldingen afgemeld voor of op de afgesproken streefdatum | 90% tot 95% | Controleer of pauzestatus (`Wacht op gebruiker`) correct is gebruikt |
| Gemiddelde doorlooptijd | Gemiddelde tijd tussen aanmelden en afmelden binnen servicetijden | Afhankelijk van prioriteit | Enkele oude openstaande kaarten trekken het gemiddelde sterk omhoog |
| Heropeningspercentage | Percentage afgemelde kaarten dat opnieuw wordt geopend | Onder 5% | Hoog percentage wijst op te snel sluiten of ongeteste oplossingen |
| Werkvoorraad (Backlog) | Aantal openstaande meldingen ouder dan de streefdatum | Zo laag mogelijk | Filter op eigen behandelaarsgroep en onderscheid `Wacht op derde` |

## Filtercriteria en berekening controleren

Klik op een widget in het TOPdesk-dashboard om de onderliggende selectie te openen. Controleer altijd welke kaarten worden meegenomen in de berekening voordat je conclusies trekt:

```text safe
Basiscontrole KPI-widget in TOPdesk:
- Periode       : Afmelddatum in de huidige maand (of laatste 30 dagen)
- Soort melding : Alleen Incidenten (standaardaanvragen en wijzigingen apart rapporteren)
- Behandelgroep : IT-Servicedesk-L1 (zonder afgesloten testmeldingen)
- Formule FCR   : (Aantal door L1 afgemelde incidenten / Totaal aantal afgemelde incidenten) x 100%
- Formule SLA   : (Aantal incidenten afgemeld binnen streefdatum / Totaal afgemelde incidenten met SLA) x 100%
```

Wil je snel de spreiding zien zonder dat een enkel extreem oud incident het beeld vertekent, exporteer dan de selectie naar CSV en controleer naast het gemiddelde ook de mediaan en de top-5 categorieen:

```text safe
Analysevragen bij een dalend oplospercentage:
1. Welke categorie steeg het sterkst deze maand (bijv. Netwerk, E-mail of Rechten)?
2. Was er een grote storing (Major Incident) met tientallen deelmeldingen op een server zoals SRV-01?
3. Ontbreken er kennisartikelen (KB) voor veelvoorkomende tweedelijns vragen die L1 zelf zou kunnen oplossen?
```

> [!VERIFIEER] De definitie van eerstlijns oplospercentage verschilt per organisatie: sommige teams meten op het veld `Eerstelijns melding` in TOPdesk, andere teams meten op `Nooit geescaleerd naar 2e lijn` via een OData-koppeling in Power BI. Vraag je teamleider welke definitie geldt.

## Voorbeeld

Tijdens de maandelijkse evaluatie van team `IT-Servicedesk-L1` bij `contoso.local` lijkt het eerstlijns oplospercentage gedaald. Na doorklikken op de widget blijkt een grote storing op `SRV-01` (`10.20.10.5`) de oorzaak:

```text output
Dashboard      : IT-Servicedesk-L1 | Periode: 01-11-2026 t/m 30-11-2026
Totaal incidenten afgemeld : 420
Door 1e lijn opgelost      : 286 (FCR = 68,1% | Doel: 75,0%)
Binnen SLA afgemeld        : 391 (SLA = 93,1% | Doel: 90,0%)
Heropend                   : 14  (3,3% | Doel: onder 5,0%)
Oorzaak daling FCR         : 48 deelmeldingen geescaleerd naar Systeembeheer (storing SRV-01, 10.20.10.5)
Gecorrigeerde FCR (zonder Major Incident): 286 / 372 = 76,9% (binnen norm)
```

## Veelvoorkomende fouten

- Alleen naar het eindpercentage kijken zonder door te klikken op de onderliggende lijst met meldingen om uitschieters of grote storingen te herkennen.
- Verzoeken (Request for Information of standaardaanvragen) en incidenten door elkaar meten, waardoor het oplospercentage en de doorlooptijd scheef worden getrokken.
- Meldingen kunstmatig op `Wacht op gebruiker` zetten om de SLA-klok te pauzeren terwijl het team zelf nog een actie moet uitvoeren.
- Oude opgeloste meldingen vergeten af te melden, waardoor de gemiddelde doorlooptijd op het dashboard onterecht sterk oploopt.

## Controle achteraf

Klik in TOPdesk op de teller of grafiekbalk van de opvallendste KPI, controleer of de filterperiode en meldingsoort kloppen en noteer minstens een concrete verbeteractie (zoals een nieuw kennisartikel) voor de topcategorie van die maand.
