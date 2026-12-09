---
id: ontwerp-sharepoint-teams-informatiearchitectuur
title: SharePoint Online en Microsoft Teams informatiearchitectuur ontwerpen
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijnen en structuursjabloon voor een vlakke SharePoint Online- en Microsoft Teams-informatiearchitectuur met hubs, sites, kanalen en rechten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Microsoft 365, SharePoint Online, Microsoft Teams]
tags: [sharepoint, teams, informatiearchitectuur, hub-site, rechten, kanalen, metadata, samenwerking]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-m365-governance-naming-expiration, ontwerp-fileserver-naar-sharepoint-migratieontwerp, ontwerp-intranet-kennisdeling-portaal, ontwerp-referentiearchitectuur-hybride-ad-m365]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder doordachte informatiearchitectuur groeien SharePoint Online en Microsoft Teams binnen enkele maanden uit tot een onoverzichtelijk woud van dubbele mappen, verbroken rechten en onvindbare bestanden. Een vlakke architectuur op basis van hubsites, losse sitecollecties en consistente kanaalafspraken zorgt ervoor dat medewerkers informatie snel vinden, veilig samenwerken en dat de structuur meebeweegt met reorganisaties.

## Ontwerpprincipes en afwegingen

Moderne SharePoint-architectuur werkt vlak: in plaats van diep geneste subsites krijgt elk team, project of organisatieonderdeel een eigen sitecollectie die logisch wordt gekoppeld aan een hubsite. Rechten worden bij voorkeur op siteniveau of via Microsoft 365-groepen beheerd, zodat beheer overzichtelijk blijft en de 260-tekenlimiet van bestandspaden niet wordt overschreden.

| Bouwsteen | Doel en gebruik | Rechtenmodel | Wanneer kiezen |
| --- | --- | --- | --- |
| Communicatiesite | Zenden van nieuws, beleid en naslagwerk | Klein aantal redacteuren, grote groep lezers | Intranet, HR-handboek, IT-kennisbank |
| Teamsite (met Teams) | Actieve samenwerking, chat en gezamenlijke bestanden | Microsoft 365-groep (eigenaren en leden) | Afdelingen, projecten, werkgroepen |
| Hubsite | Navigatie, huisstijl en geaggregeerde zoekscope | Geen automatische overerving van rechten (optioneel leesrechten) | Bundelen van gerelateerde afdelingen of domeinen |
| Privé- of gedeeld kanaal | Afgeschermde of externe deelverzameling binnen een Team | Aparte SharePoint-site achter de schermen | Vertrouwelijk MT-overleg of samenwerking met leverancier |

## Aanpak en sjabloon

Begin met het in kaart brengen van de organisatiedomeinen en scheid zenden (intranet) strikt van samenwerken (Teams). Beperk mapdiepte tot maximaal drie niveaus en gebruik metadata (zoals documenttype, status en afdeling) om documenten te filteren. Leg het ontwerp vast in een site- en hubmatrix voordat je de eerste site aanmaakt.

```text safe
Sjabloon Informatiearchitectuur SharePoint & Teams
1. Hub-indeling:
   - Hub 1: Organisatie & Intranet (Communicatiesites: Nieuws, HR, Kwaliteit)
   - Hub 2: Primaire Processen (Teamsites per afdeling of klantgroep)
   - Hub 3: Projecten & Programma's (Tijdelijke Teamsites met einddatum)

2. Standaard per Teamsite:
   - Eigenaarschap : Minimaal 2 eigenaren (continuiteit bij uitval)
   - Kanalen       : Algemeen + max. 5 functionele kanalen per werkstroom
   - Bibliotheken  : Documenten (standaard) + optioneel 1 archiefbibliotheek
   - Rechten       : Geen unieke rechten op losse bestanden; splits bij afwijkend
                     vertrouwelijkheidsniveau naar een aparte site of privenkanaal

3. Metadata en padlengte:
   - Max. mapdiepte: 3 niveaus onder kanaalmap
   - Verplichte kolommen (waar zinvol): Documentstatus (Concept/Definitief/Archief)
```

## Voorbeeld

Een middelgrote zorginstelling met 450 medewerkers stapt over van een lokale schijfstructuur naar Microsoft 365. De oude structuur had negen mapniveaus en tientallen verbroken rechten. In het nieuwe ontwerp worden drie hubsites ingericht en worden vertrouwelijke cliëntdossiers buiten Teams gehouden in het ECD, terwijl beleids- en teamdocumenten een vaste plek krijgen.

```text output
Informatiearchitectuur Zorginstelling De Linde (450 medewerkers):
- Hub: Intranet-Linde (Communicatiesites)
  - Site: Kwaliteit & Protocollen (Lezen: Alle medewerkers | Bewerken: Team Kwaliteit)
  - Site: HR & Roostering         (Lezen: Alle medewerkers | Bewerken: HR-redactie)
- Hub: Zorgteams-Linde (Teamsites met Teams)
  - Team: Zorgteam Noord          (Kanalen: Algemeen, Rooster, Overleg, Scholing)
  - Team: Zorgteam Zuid           (Kanalen: Algemeen, Rooster, Overleg, Scholing)
  - Privekanaal per team: Teamleiding (Alleen teamleider + zorgmanager)
- Hub: Projecten-Linde (Tijdelijke Teamsites)
  - Team: PRJ-2026-ECD-Migratie   (Gedeeld kanaal: Leverancier-ECD)

Resultaat:
- Gemiddelde mapdiepte teruggebracht van 9 naar 2 niveaus
- 0 unieke bestandsrechten; alle rechten via Entra-groepen en M365-groepen
```

## Veelvoorkomende fouten

- **Subsites gebruiken zoals vroeger**: subsites maken herstructureren bij een reorganisatie complex en worden door Microsoft niet meer aanbevolen voor moderne omgevingen.
- **Unieke rechten uitdelen op tientallen losse mappen**: dit veroorzaakt onbeheersbare rechtenstructuren, tragere bibliotheken en onbedoelde datalekken bij functiewisselingen.
- **Voor elk klein onderwerp een nieuw Team aanmaken**: medewerkers raken het overzicht kwijt door tientallen vergelijkbare Teams en schakelen terug naar e-mailbijlagen.
- **Bestanden synchroniseren zonder limieten in OneDrive**: het synchroniseren van bibliotheken met meer dan 100.000 bestanden leidt tot synchronisatiefouten en hoge CPU-belasting op werkplekken.

## Controle achteraf

- Controleer of elke sitecollectie minimaal twee eigenaren heeft en gekoppeld is aan de juiste hubsite.
- Verifieer dat de rechtenstructuur nergens steunt op losse gebruikersrechten op bestandsniveau.
- Test met een representatieve eindgebruiker of veelgebruikte beleidsdocumenten binnen drie klikken of één zoekopdracht vindbaar zijn.
- Controleer de maximale padlengte en het aantal items per bibliotheek om OneDrive-synchronisatieproblemen te voorkomen.
---
id: ontwerp-m365-governance-naming-expiration
title: Microsoft 365 Groups en Teams governance ontwerpen
category: ontwerp
subcategory: Governance en advies
description: Ontwerp voor een gestructureerd aanvraagproces, eenduidige naamgevingsconventies en automatisch vervalbeleid om wildgroei in Microsoft 365 Groups en Teams te voorkomen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Microsoft 365, Governance, Microsoft Teams]
tags: [governance, m365-groups, teams, naamgeving, vervalbeleid, levenscyclus, aanvraagproces, wildgroei]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-sharepoint-teams-informatiearchitectuur, ontwerp-m365-extern-delen-b2b-beleid, ontwerp-schaduw-it-beheersen-saas-beleid, ontwerp-m365-sensitivity-labels-purview]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard mag elke medewerker in Microsoft 365 onbeperkt nieuwe Teams en Microsoft 365-groepen aanmaken. Dat leidt snel tot wildgroei (sprawl), lege testteams, dubbele projectruimtes en verouderde data zonder eigenaar. Een goed governanceontwerp combineert gebruiksvriendelijkheid met duidelijke spelregels voor aanvraag, naamgeving, levenscyclus en opruiming.

## Ontwerpprincipes en afwegingen

Governance werkt alleen als het de medewerker helpt in plaats van tegenwerkt. Een volledig gesloten aanvraagproces met een doorlooptijd van twee weken stimuleert schaduw-IT, terwijl volledig vrijlaten leidt tot beheerchaos. Kies daarom een model dat past bij de omvang en volwassenheid van de organisatie.

| Governance-model | Aanmaakrechten | Doorlooptijd | Geschikt voor |
| --- | --- | --- | --- |
| Volledig open met kaders | Alle medewerkers | Direct | Kleine teams (< 50 gebruikers) met sterke werkafspraken |
| Gecontroleerde selfservice | Via aanvraagformulier + automatische goedkeuring | 5 tot 15 minuten | MKB, onderwijs en overheid (100 tot 2.500 gebruikers) |
| Centrale IT-aanmaak | Alleen servicedesk of applicatiebeheer | 1 tot 3 werkdagen | Strikte compliance-omgevingen of zeer kleine wijzigingsvolumes |

Naast het aanvraagproces vormen naamgevingsbeleid (prefixen op basis van type of afdeling), blokkeringslijsten voor verboden woorden (zoals Directie of HR) en vervalbeleid (expiration policy) de kern van levenscyclusbeheer.

## Aanpak en sjabloon

Beperk het direct aanmaken van Microsoft 365-groepen tot een specifieke beveiligingsgroep en bied een eenvoudig aanvraagportaal aan (bijvoorbeeld via een formulier en Power Automate of de ITSM-tool). Koppel elke nieuwe werkruimte aan een vast sjabloon, naamgevingsconventie en een automatische verlengingscheck.

```text safe
Governance-sjabloon Microsoft 365 Groups & Teams
1. Aanmaakbeperking:
   - Entra ID-groep 'SG-M365-GroupCreators' mag groepen aanmaken
   - Overige medewerkers gebruiken het aanvraagformulier in het serviceportaal

2. Naamgevingsconventie (Prefix - Naam):
   - AFD-[Naam] : Permanente afdelingsruimte (bijv. AFD-Financien)
   - PRJ-[Jaar]-[Naam] : Tijdelijk project (bijv. PRJ-2026-Website)
   - EXT-[Klant/Partner]-[Naam] : Samenwerking met externe gasten
   - WKG-[Naam] : Interne werkgroep of commissie
   - Geblokkeerde woorden: Directie, Bestuur, HR, Payroll, Security, Admin

3. Vervalbeleid en eigenaarschap:
   - Minimale eigenaren : 2 (verplicht bij aanvraag)
   - Vervaltermijn      : 365 dagen voor PRJ/WKG/EXT; vrijgesteld voor AFD
   - Waarschuwingen     : 30, 15 en 1 dag voor vervaldatum naar eigenaren
   - Actie na verval    : 30 dagen soft-delete, daarna permanente verwijdering
   - Eigenaar-loos beleid: Automatische melding naar actiefste lid bij 0 eigenaren
```

## Voorbeeld

Een Nederlandse gemeente met 650 ambtenaren had in twee jaar tijd 1.140 Teams opgebouwd, waarvan ruim 40 procent al een jaar inactief was en 180 Teams geen actieve eigenaar meer hadden. Met een nieuw governanceontwerp wordt selfservice via de bestaande TOPdesk-catalogus gekoppeld aan geautomatiseerde aanmaak en een jaarlijks vervalbeleid.

```text output
Inrichting Gemeente Rivierland (650 gebruikers):
- Aanvraagroute : Serviceportaal -> kies type (Afdeling / Project / Extern)
- Goedkeuring   : Automatisch voor Project/Werkgroep; teamleider voor Extern
- Voorziening   : Power Automate maakt Team + prefix + standaardkanalen + label
- Vervalbeleid  : 365 dagen voor PRJ-* en EXT-*; automatische verlenging bij activiteit
- Gastbeheer    : Halfjaarlijkse Access Review op alle EXT-*-groepen

Meetbaar effect na 6 maanden:
- Aantal nieuwe dubbele Teams gedaald met 78%
- 390 inactieve Teams gecontroleerd gearchiveerd of opgeruimd
- 0 eigenaarloze Teams door wekelijkse controle op minimaal 2 eigenaren
```

## Veelvoorkomende fouten

- **Aanvraagproces te traag maken**: als medewerkers dagen moeten wachten op een projectteam, wijken ze uit naar WhatsApp, persoonlijke Google Drive of losse e-mails.
- **Alleen één eigenaar verplichten**: zodra die medewerker vertrekt of langdurig uitvalt, kan niemand meer leden toevoegen of verlengingsmeldingen goedkeuren.
- **Afdelingsteams meenemen in een streng vervalbeleid zonder uitzondering**: hierdoor dreigen cruciale afdelingsbestanden per ongeluk in soft-delete te belanden.
- **Vergeten dat archiveren iets anders is dan verwijderen**: projectteams met wettelijke bewaarplicht mogen niet zomaar verwijderd worden; koppel eerst het juiste retentielabel.

## Controle achteraf

- Test met een standaard gebruikersaccount of direct aanmaken van een Team in de Teams-client inderdaad geblokkeerd is.
- Controleer of het aanvraagformulier binnen de afgesproken doorlooptijd een Team oplevert met de juiste prefix en minimaal twee eigenaren.
- Verifieer de lijst met geblokkeerde woorden en de instellingen van het vervalbeleid in het Microsoft Entra-beheercentrum.
- Plan een kwartaalrapportage op inactieve groepen, eigenaarloze Teams en externe gastaccounts.
---
id: ontwerp-m365-extern-delen-b2b-beleid
title: Extern delen in SharePoint, OneDrive en Teams veilig ontwerpen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerp voor gelaagd extern delen met Microsoft Entra B2B, gedeelde kanalen en vervaldata voor deellinks zonder de samenwerking met partners te blokkeren.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Microsoft 365, Security, Entra ID]
tags: [extern-delen, b2b, gasttoegang, sharepoint, onedrive, teams, deellinks, access-reviews]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-m365-governance-naming-expiration, ontwerp-m365-sensitivity-labels-purview, ontwerp-sharepoint-teams-informatiearchitectuur, entra-tenantlandschap-keuze-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties werken dagelijks samen met klanten, leveranciers, accountants en ketenpartners. Als extern delen in Microsoft 365 te ruim staat ingesteld, ontstaan anonieme links die eindeloos geldig blijven en ongemerkt gedeeld kunnen worden. Als extern delen volledig wordt dichtgezet, sturen medewerkers bestanden weer onversleuteld via e-mail of publieke diensten. Een gelaagd B2B-ontwerp voorkomt beide uitersten.

## Ontwerpprincipes en afwegingen

Het delen van gegevens werkt volgens het principe van de meest restrictieve instelling: de combinatie van Entra ID-gastinstellingen, SharePoint-tenantniveau, siteniveau en eventueel vertrouwelijkheidslabels bepaalt wat er daadwerkelijk mag. Maak expliciet onderscheid tussen incidenteel een document delen en structureel samenwerken in een externe projectruimte.

| Deelniveau | Werking en authenticatie | Risicoprofiel | Aanbevolen toepassing |
| --- | --- | --- | --- |
| Iedereen (Anonieme link) | Geen inlog vereist; iedereen met link heeft toegang | Hoog | Standaard UIT; alleen op specifieke openbare brochuresite |
| Nieuwe en bestaande gasten | Verificatie via eenmalige code of Entra B2B-account | Gemiddeld | Project- en klantsites met vervaldatum op links |
| Alleen bestaande gasten | Alleen vooraf goedgekeurde gasten in Entra ID | Laag-gemiddeld | Ketenpartners met vaste samenwerkingsovereenkomst |
| Alleen binnen organisatie | Geen externe toegang toegestaan | Laag | Interne afdelingssites, HR, Financiën, directie |

Overweeg Microsoft Teams Shared Channels (B2B Direct Connect) voor vaste ketenpartners met eigen Microsoft 365-tenant, zodat gebruikers niet steeds van tenant hoeven te wisselen.

## Aanpak en sjabloon

Richt een standaardniveau in op tenantniveau dat veilige samenwerking toestaat, maar schakel extern delen per standaard uit op gevoelige interne sites. Koppel verplichte MFA voor gasten via Conditional Access en richt periodieke toegangsbeoordelingen (Access Reviews) in zodat oud-partners automatisch worden verwijderd.

```text safe
Ontwerpsjabloon Extern Delen & B2B-beleid
1. Tenantniveau (SharePoint & OneDrive):
   - SharePoint : Nieuwe en bestaande gasten (standaard per nieuwe site: Alleen intern)
   - OneDrive   : Nieuwe en bestaande gasten (alleen specifieke personen, geen anoniem)
   - Standaardlinktype : Specifieke personen (NOOIT 'Iedereen' of 'Organisatiebreed')
   - Linkvervaldatum   : Maximaal 30 dagen voor externe links

2. Siteniveau (gestuurd via vertrouwelijkheidslabel):
   - Label 'Intern'      : Extern delen geblokkeerd
   - Label 'Extern-B2B'  : Alleen geverifieerde gasten, verplichte MFA via CA

3. Entra ID B2B & Beveiliging:
   - Domeinbeperking     : Blokkeer consumentendomeinen waar mogelijk, of whitelist partners
   - Conditional Access  : Verplichte MFA voor alle gastaccounts + sessielimiet
   - Levenscyclus gasten : Access Review elke 90 dagen; inactieve gasten > 180 dagen verwijderen
```

## Voorbeeld

Een technisch adviesbureau met 180 medewerkers deelt regelmatig bouwtekeningen en offertes met aannemers en gemeenten. Voorheen stonden anonieme links aan en bleven tientallen oud-stagiairs en externe adviseurs jarenlang toegang houden tot projectmappen. Het nieuwe ontwerp scheidt interne bedrijfsvoering strikt van externe projectruimtes.

```text output
Beleid Technisch Adviesbureau Kwadraat (180 medewerkers):
- Interne sites (HR, Financien, Directie) : Extern delen UIT
- Projectsites (EXT-Klant-Project)        : Alleen 'Specifieke personen' + MFA verplicht
- Anonieme links                          : Volledig uitgeschakeld op tenantniveau
- Linkgeldigheid                          : Automatisch verval na 30 dagen
- B2B Direct Connect                      : Geactiveerd voor 3 vaste bouwpartners
- Access Review                           : Elke 90 dagen automatische controle door projectleider

Beveiligingswinst:
- 412 verouderde gastaccounts opgeschoond tijdens invoering
- 100% van externe toegang herleidbaar op naam en beschermd met MFA
```

## Veelvoorkomende fouten

- **Standaardlink op 'Iedereen in de organisatie' laten staan**: medewerkers delen per ongeluk gevoelige OneDrive-documenten met de hele organisatie in plaats van één collega.
- **Extern delen volledig blokkeren zonder alternatief**: gebruikers sturen bestanden alsnog via WeTransfer of privémail, waardoor elk zicht en auditspoor verdwijnt.
- **Gastaccounts nooit opschonen**: voormalige leveranciers en zzp'ers behouden maanden na afloop van een opdracht nog toegang tot gedeelde projectdocumenten.
- **Vergeten dat Conditional Access ook voor gasten geconfigureerd moet worden**: zonder expliciet beleid voor externe identiteiten kunnen gasten inloggen zonder MFA.

## Controle achteraf

- Test met een extern testaccount of anonieme links niet aangemaakt kunnen worden en of externe toegang MFA afdwingt.
- Controleer of nieuw aangemaakte interne sites standaard geen extern delen toestaan.
- Verifieer of de vervaldatum van externe deellinks correct is ingesteld en zichtbaar is in het deelscherm.
- Controleer of periodieke Access Reviews actief zijn voor alle externe projectgroepen en of niet-bevestigde gasten automatisch worden verwijderd.
---
id: ontwerp-m365-sensitivity-labels-purview
title: Vertrouwelijkheidslabels en versleuteling ontwerpen in Microsoft Purview
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerp voor een heldere labeltaxonomie, automatische versleuteling en containerbeleid in Microsoft Purview om gevoelige gegevens duurzaam te beschermen.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Microsoft 365, Security, Microsoft Purview]
tags: [purview, sensitivity-labels, classificatie, versleuteling, dlp, informatiebeveiliging, avg, rechtenbeheer]
wp: [P2-K1-W1, B1-K2-W2]
related: [data-classificatie-retentieplan, ontwerp-m365-extern-delen-b2b-beleid, ontwerp-m365-governance-naming-expiration, ontwerp-email-archivering-journal-retentie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele beveiliging richt zich op de opslaglocatie, zoals een beveiligde map of firewall. Zodra een document wordt gedownload of doorgestuurd, vervalt die bescherming. Met vertrouwelijkheidslabels (Sensitivity Labels) in Microsoft Purview reist de classificatie en versleuteling mee met het document of de e-mail, en stuur je tegelijk beveiligingsinstellingen van Teams en SharePoint-sites aan.

## Ontwerpprincipes en afwegingen

Een effectieve labeltaxonomie is eenvoudig genoeg voor elke medewerker om binnen drie seconden de juiste keuze te maken. Beperk het aantal hoofdlabels tot vier of vijf en gebruik sublabels alleen waar versleuteling of deelgedrag daadwerkelijk verschilt. Pas automatische versleuteling gericht toe, omdat versleutelde bestanden soms beperkingen geven bij verouderde externe applicaties of oudere PDF-viewers.

| Hoofdlabel | Doelgroep en inhoud | Versleuteling | Containerbeleid (Teams/SharePoint) |
| --- | --- | --- | --- |
| Openbaar | Persberichten, brochures, website-inhoud | Nee | Extern delen toegestaan (geen gastenrestrictie) |
| Intern | Dagelijkse werkdocumenten, notulen, procedures | Nee (standaardlabel) | Alleen interne toegang, geen anonieme links |
| Vertrouwelijk | Contracten, persoonsgegevens, financiële cijfers | Optioneel (sublabel Alleen Intern / Specifieke Externen) | Extern delen beperkt, downloaden op onbeheerde devices geblokkeerd |
| Strikt Vertrouwelijk | Medische dossiers, fusieplannen, beveiligingssleutels | Verplicht (alleen benoemde personen, niet doorsturen) | Privé-team verplicht, geen extern delen, strenge CA-controle |

## Aanpak en sjabloon

Start altijd in een fase zonder harde versleuteling zodat gebruikers wennen aan het classificeren en je inzicht krijgt in het documentlandschap. Schakel daarna stap voor stap verplichte labeling, containerlabels voor Teams/SharePoint en automatische detectie van gevoelige informatietypen (zoals BSN-nummers of IBAN-gegevens) in.

```text safe
Ontwerpsjabloon Purview Sensitivity Labels
1. Taxonomie (4 hoofdlabels + gerichte sublabels):
   - 1. Openbaar
   - 2. Intern (Standaardlabel voor nieuwe documenten en e-mails)
   - 3. Vertrouwelijk
        - 3a. Vertrouwelijk - Alle medewerkers (versleuteld voor eigen tenant)
        - 3b. Vertrouwelijk - Intern en Geselecteerde Externen (gebruiker kiest rechten)
   - 4. Strikt Vertrouwelijk (versleuteld, alleen lezen/bewerken, geen print/doorsturen)

2. Beleidsregels (Label Policy):
   - Verplicht labelen     : Aan voor Office-documenten en e-mail (met standaardlabel 'Intern')
   - Motivatie bij verlagen: Verplicht tekstveld bij wijzigen van hoog naar laag label
   - Visuele markering     : Voettekst op Vertrouwelijk en Strikt Vertrouwelijk

3. Automatische classificatie (bij geschikte licentie):
   - Regel: >= 3 BSN-nummers in document -> voorstel of auto-label 'Vertrouwelijk - Intern'
   - Simulatiemodus: Minimaal 14 dagen draaien en vals-positieven bijstellen voor activatie
```

## Voorbeeld

Een regionale onderwijsstichting met 900 medewerkers verwerkt leerlingdossiers, toetsresultaten en personeelsgegevens onder de AVG. Na een incident waarbij een Excel-bestand met leerlinggegevens per ongeluk naar een verkeerd extern adres werd gemaild, ontwerpt de stichting een Purview-labelstructuur met automatische versleuteling voor gevoelige bestanden.

```text output
Invoering Stichting Onderwijs Midden (900 medewerkers):
- Fase 1 (maand 1): Publicatie 4 hoofdlabels + standaardlabel 'Intern' (zonder blokkades)
- Fase 2 (maand 2): Containerlabels gekoppeld aan alle 120 Teams en SharePoint-sites
- Fase 3 (maand 3): Activatie sublabel 'Vertrouwelijk - Alleen Stichting' met versleuteling
- Fase 4 (maand 4): Auto-labeling actief voor bestanden met >= 5 BSN- of leerlingnummers

Praktijktest bij foutief verzonden e-mail:
- Bestand met label 'Vertrouwelijk - Alleen Stichting' naar extern adres gemaild
- Externe ontvanger kan bijlage niet openen (authenticatie geweigerd)
- Geen datalek met meldplicht bij Autoriteit Persoonsgegevens door effectieve versleuteling
```

## Veelvoorkomende fouten

- **Te veel labels en sublabels ontwerpen**: meer dan zeven keuzes zorgen voor keuzestress, waardoor medewerkers standaard het laagste label kiezen.
- **Direct versleuteling aanzetten op het label 'Intern'**: dit breekt samenwerking met legitieme ketenpartners, verstoort geautomatiseerde koppelingen en veroorzaakt een piek bij de servicedesk.
- **Geen co-authoring en SharePoint-ondersteuning voor versleutelde bestanden inschakelen**: zonder deze tenantinstelling kunnen versleutelde Office-bestanden niet meer tegelijk in de browser worden bewerkt of doorzocht.
- **Automatisering activeren zonder simulatiemodus**: foutieve detectieregels labelen onterecht facturen of ordernummers als BSN, wat de bedrijfsvoering hindert.

## Controle achteraf

- Controleer of versleutelde bestanden in SharePoint Online nog steeds doorzoekbaar zijn en gelijktijdig bewerkt kunnen worden (co-authoring).
- Test met een extern account of een versleuteld bestand met label `Vertrouwelijk - Alle medewerkers` buiten de organisatie daadwerkelijk onleesbaar blijft.
- Verifieer in de Purview-activiteitenverkenner of labelverlagingen met motivatie correct worden gelogd.
- Controleer of de labelnamen en toelichtingen (tooltips) in de Office-apps begrijpelijk zijn voor niet-technische medewerkers.
---
id: ontwerp-m365-backup-strategie-saas-risicos
title: Back-uparchitectuur voor SaaS ontwerpen bij Microsoft 365 en Google Workspace
category: ontwerp
subcategory: Continuiteit
description: Ontwerp voor een onafhankelijke SaaS-back-uparchitectuur volgens het Shared Responsibility Model, inclusief RPO/RTO-doelen, onveranderbaarheid en hersteltests.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Microsoft 365, Back-up]
tags: [saas-backup, microsoft-365, shared-responsibility, ransomware, retentie, rpo, rto, hersteltest]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-back-up-3-2-1-1-0-regel-toepassen, data-classificatie-retentieplan, ontwerp-email-archivering-journal-retentie, ontwerp-referentiearchitectuur-hybride-ad-m365]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties veronderstellen dat data in Microsoft 365 of Google Workspace automatisch veilig is tegen verlies omdat het in de cloud staat. Volgens het Shared Responsibility Model garandeert de SaaS-leverancier de beschikbaarheid van het platform, maar blijft de klant zelf verantwoordelijk voor bescherming tegen per ongeluk verwijderen, kwaadwillende insiders, ransomware-synchronisatie en accountovername. Een onafhankelijke SaaS-back-uparchitectuur dicht dit gat.

## Ontwerpprincipes en afwegingen

Standaard prullenbakken en retentiebeleid binnen dezelfde tenant zijn waardevol, maar vormen geen volwaardige back-up. Als een aanvaller Global Administrator-rechten bemachtigt, kunnen retentiebeleid, prullenbakken en versies in dezelfde beheeromgeving worden gemanipuleerd of ingekort. Een volwassen back-upontwerp scheidt daarom de back-upopslag, authenticatie en beheerrollen volledig van de productietenant.

| Beschermingslaag | Wat het wel dekt | Wat het niet dekt | Rol in ontwerp |
| --- | --- | --- | --- |
| Prullenbak en versiebeheer | Snelle fout van gebruiker binnen 30-93 dagen | Massale versleuteling, verwijdering na 93 dagen, tenant-compromis | Eerste lijn voor dagelijks herstel |
| Purview-retentiebeleid | Voorkomen van permanente verwijdering voor compliance | Snel punt-in-tijd herstel van hele SharePoint-site of mailbox | Wettelijke bewaarplicht en eDiscovery |
| Externe SaaS-back-up (immutabel) | Onafhankelijke kopie buiten tenant, snel bulkherstel | Vervangt geen directe beveiliging of toegangscontrole | Primaire continuiteits- en ransomware-bescherming |

## Aanpak en sjabloon

Inventariseer eerst welke SaaS-workloads kritiek zijn: Exchange Online, SharePoint Online, OneDrive for Business, Microsoft Teams (inclusief chat- en kanaalmetadata) en Entra ID-configuratie. Bepaal per workload de Recovery Point Objective (RPO) en Recovery Time Objective (RTO), en eis dat de back-upoplossing data versleuteld en onveranderbaar (immutable) opslaat binnen de EU.

```text safe
Ontwerpsjabloon SaaS-Back-uparchitectuur (Microsoft 365)
1. Scope van workloads:
   - Exchange Online  : Alle actieve en gedeelde mailboxen
   - SharePoint Online: Alle productiesites en documentbibliotheken
   - OneDrive         : Alle gebruikers met actieve licentie
   - Teams            : Bestanden, kanalen, instellingen (en chat indien vereist)
   - Entra ID         : Gebruikers, groepen, Conditional Access en app-registraties

2. Architectuureisen:
   - Scheiding        : Aparte beheerportal met eigen MFA (geen SSO via M365-tenant)
   - Onveranderbaarheid: Object Lock / Immutable storage (verwijderen geblokkeerd)
   - Datasoevereiniteit: Opslag en verwerking uitsluitend in EU-datacenters
   - Versleuteling    : AES-256 at rest en TLS 1.2+ in transit

3. Retentie- en hersteldoelen:
   - Frequentie (RPO) : Minimaal 2x tot 4x per dag
   - Hersteltijd (RTO): < 4 uur voor kritieke mailboxen en kernsites
   - Retentieschema   : 30 dagen dagelijks, 12 maanden maandelijks, 7 jaar jaarlijks (indien vereist)
```

## Voorbeeld

Een middelgroot accountantskantoor met 110 medewerkers werkt volledig in Microsoft 365. Tijdens een risicoanalyse blijkt dat een uitdiensttreding waarbij een licentie wordt ingetrokken na 30 dagen leidt tot verlies van de OneDrive- en mailboxinhoud, en dat een gecompromitteerd beheeraccount alle klantdossiers in SharePoint zou kunnen wissen. Het kantoor kiest voor een gescheiden cloud-to-cloud back-upoplossing in een Nederlands/EU-datacenter.

```text output
Back-upontwerp Accountantskantoor Van Dijk (110 gebruikers):
- Workloads    : 110 mailboxen, 24 gedeelde mailboxen, 45 SharePoint-sites, 110 OneDrives, Entra ID
- Opslaglocatie: EU-West (onafhankelijke cloudopslag, immutable ingesteld)
- Beheertoegang: 2 beheerders met hardware-FIDO2-sleutel, los van Entra ID-wachtwoord
- RPO / RTO    : 3x daags back-up (RPO 8 uur) | RTO 2 uur voor losse bestanden, 8 uur voor hele site
- Kostenmodel  : Vast bedrag per gebruiker inclusief onbeperkte retentie van 7 jaar voor uitdiensttreders

Hersteltest (kwartaal 1):
- Scenario: Volledige klantsite (45 GB, 18.000 bestanden) verwijderd in testomgeving
- Resultaat: Teruggezet inclusief rechtenstructuur naar herstelsite in 1 uur en 42 minuten
```

## Veelvoorkomende fouten

- **SSO via de eigen Microsoft 365-tenant gebruiken voor het back-upbeheer**: als een aanvaller de M365-tenant overneemt, kan hij direct inloggen op de back-upomgeving en back-ups verwijderen.
- **Vergeten dat ook Entra ID-configuratie kwetsbaar is**: zonder back-up van groepen, Conditional Access-regels en applicatieregistraties duurt herstel na een beheerfout onnodig lang.
- **Geen rekening houden met API-throttling van Microsoft**: bij grootschalig herstel van terabytes aan SharePoint-data beperkt Microsoft de schrijfsnelheid; plan daarom herstelprioriteiten vooraf.
- **Back-ups wel maken maar nooit testen**: pas bij een echte hersteltest blijkt of versies, metadata en rechten daadwerkelijk bruikbaar terugkomen.

## Controle achteraf

- Verifieer dat de beheeraccounts van de SaaS-back-up volledig losstaan van de productie-Entra ID-tenant en beschermd zijn met phishing-bestendige MFA.
- Controleer of de immutability-instelling actief is en of een beheerder geen back-ups voortijdig kan verwijderen.
- Voer minimaal tweemaal per jaar een gedocumenteerde hersteltest uit voor een mailbox, een SharePoint-bibliotheek en een verwijderde gebruiker.
- Controleer of de verwerkersovereenkomst en de datacenters van de back-upleverancier voldoen aan de AVG-eisen van de organisatie.
---
id: ontwerp-intranet-kennisdeling-portaal
title: Digitaal intranet en intern kennisportaal ontwerpen
category: ontwerp
subcategory: Architectuur
description: Ontwerpkader voor een effectief intern intranet en kennisportaal met helder eigenaarschap, doelgerichte zoekstructuur en duurzame gebruikersadoptie.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, SharePoint Online, Microsoft 365, Kennisbeheer]
tags: [intranet, kennisportaal, zoekstructuur, eigenaarschap, redactie, adoptie, sharepoint, navigatie]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-sharepoint-teams-informatiearchitectuur, ontwerp-digitale-werkplek-notificatie-focusbeleid, ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-m365-governance-naming-expiration]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een intranet faalt zelden op de techniek, maar vrijwel altijd op verouderde pagina's, onvindbare procedures en onduidelijk eigenaarschap. Een doordacht ontwerp voor een intranet en intern kennisportaal verbindt organisatiecommunicatie, dagelijkse werkinstructies en snelkoppelingen naar applicaties op één herkenbare startpagina, zodat medewerkers minder tijd verliezen aan zoeken en minder herhaalvragen bij HR of IT neerleggen.

## Ontwerpprincipes en afwegingen

Ontwerp de navigatie vanuit taken van de medewerker ("Hoe vraag ik verlof aan?", "Waar meld ik een storing?") in plaats van het organogram. Gebruik taakgerichte pagina's met korte teksten en vaste reviewdata, en reserveer PDF-bestanden alleen voor officiële, onveranderlijke documenten zoals statuten of ondertekende reglementen.

| Intranet-onderdeel | Primaire functie | Eigenaar | Actualisatie-ritme |
| --- | --- | --- | --- |
| Startpagina & Nieuws | Organisatiebreed nieuws, actuele meldingen en applicatie-links | Communicatie | Wekelijks tot dagelijks |
| Kennisbank & Werkinstructies | Stap-voor-stap handleidingen voor HR, IT, Facilitair en Kwaliteit | Vakinhoudelijke redacteur | Halfjaarlijkse reviewdatum |
| Afdelings- en projectportaal | Koppeling naar relevante Teams-ruimtes en contactpersonen | Afdelingshoofd / beheerder | Bij wijziging team of rol |
| Zoek- en bladwijzerlaag | Gecureerde zoekresultaten (Bookmarks, Acroniemen, Q&A) | Kennisbeheer / IT | Maandelijks bijsturen op zoektermen |

## Aanpak en sjabloon

Richt een centrale SharePoint-communicatiesite in als homesite en koppel deze aan Microsoft Teams (via Viva Connections) zodat medewerkers het intranet direct in hun dagelijkse werkruimte openen. Stel voor elk kennisartikel een verplichte eigenaar en herzieningsdatum in en stuur automatisch herinneringen voordat pagina's verouderen.

```text safe
Ontwerpsjabloon Intranet & Kennisportaal
1. Topnavigatie (maximaal 5 tot 6 taakgerichte hoofditems):
   - Nieuws & Agenda
   - Mijn Werk (HR, Verlof, Declaraties, Rooster)
   - Kennisbank & Handleidingen (IT, Facilitair, Veiligheid)
   - Organisatie & Collega's (Wie-is-wie, Locaties)
   - Applicaties & Portalen (SSO-snelkoppelingen)

2. Kennisartikel-standaard (verplichte velden per pagina):
   - Pagina-eigenaar     : Benoemde medewerker (geen anonieme afdeling)
   - Laatst gecontroleerd: Datum (automatische taak na 180 dagen)
   - Doelgroep           : Alle medewerkers / Specifieke locatie of rol (Audience Targeting)
   - Formaat             : Webpagina met koppen; geen losse Word- of PDF-bijlagen voor instructies

3. Zoekoptimalisatie (Microsoft Search):
   - Top 30 meest gezochte termen voorzien van vaste Bookmarks (bijv. 'verlof', 'vpn', 'declaratie')
   - Interne afkortingen vastleggen in de acroniemenlijst
```

## Voorbeeld

Een mbo-onderwijsinstelling met 380 medewerkers en vier leslocaties had instructies verspreid over oude PDF's, e-mails en losse mappen. De IT- en HR-servicedesk kregen wekelijks tientallen standaardvragen. Door één gecentraliseerd intranet met zoek-bookmarks, doelgroepfiltering per locatie en halfjaarlijkse pagina-reviews daalde de zoekfrustratie merkbaar.

```text output
Intranetontwerp ROC Noordkust (380 medewerkers, 4 locaties):
- Homesite      : 'Kustplein' (SharePoint Communicatiesite + Viva Connections in Teams)
- Doelgroepen   : Nieuws en roostermeldingen gefilterd op locatie (Entra-groepen per campus)
- Redactiemodel : 1 hoofdredacteur (Communicatie) + 8 decentrale kenniseigenaren (HR, IT, Facilitair)
- Zoeksturing   : 35 Bookmarks ingericht op basis van topzoektermen uit eerste 30 dagen

Resultaat na 4 maanden:
- 32% minder standaardvragen ('wachtwoord', 'verlof', 'printer') bij IT- en HR-servicedesk
- 94% van de kennisartikelen heeft een geldige reviewdatum jonger dan 6 maanden
- Gemiddeld 86% wekelijkse actieve bezoekers dankzij directe integratie in Microsoft Teams
```

## Veelvoorkomende fouten

- **Navigatie indelen op basis van het organogram**: nieuwe medewerkers weten niet of een parkeerpas bij Facilitair, HR of Bedrijfsvoering hoort; taakgerichte navigatie lost dit op.
- **Word- en PDF-bestanden uploaden in plaats van webpagina's maken**: losse documenten zijn slecht leesbaar op mobiel, worden minder goed doorzocht en raken sneller uit synchronisatie.
- **Geen redactioneel eigenaarschap beleggen na livegang**: zonder vaste eigenaren en reviewcyclus veroudert het intranet binnen een jaar en verliezen medewerkers het vertrouwen.
- **Zoekstatistieken nooit analyseren**: juist zoekopdrachten zonder klikresultaat tonen precies welke kennisartikelen ontbreken of verkeerde termen gebruiken.

## Controle achteraf

- Test de navigatie en zoekfunctie met vijf medewerkers uit verschillende afdelingen aan de hand van tien realistische praktijkvragen.
- Controleer of elke kennisbankpagina een benoemde eigenaar en een ingestelde herzieningsdatum heeft.
- Verifieer de leesbaarheid en werking van het intranet op zowel desktop (Teams/browser) als mobiele apparaten.
- Controleer of de maandelijkse rapportage van zoekopdrachten zonder resultaat is belegd bij de hoofdredacteur.
---
id: ontwerp-power-platform-lowcode-governance
title: Low-code en Power Platform governance ontwerpen
category: ontwerp
subcategory: Governance en advies
description: Ontwerp voor beheerste inzet van Microsoft Power Platform met gescheiden omgevingen, DLP-beleid, connectorclassificatie en een Center of Excellence.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Power Platform, Microsoft 365, Governance]
tags: [power-platform, low-code, dlp, omgevingen, power-automate, power-apps, coe, schaduw-it]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-schaduw-it-beheersen-saas-beleid, ontwerp-m365-governance-naming-expiration, ontwerp-m365-sensitivity-labels-purview, entra-tenantlandschap-keuze-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Power Apps, Power Automate en Copilot Studio kunnen medewerkers in korte tijd formulieren, goedkeuringsflows en bedrijfsapplicaties bouwen. Zonder governance ontstaan er echter bedrijfskritische apps in de standaardomgeving die gekoppeld zijn aan persoonlijke accounts en onbedoeld gevoelige data doorsturen naar externe clouddiensten. Een goed Power Platform-governanceontwerp stimuleert innovatie binnen veilige technische grenzen.

## Ontwerpprincipes en afwegingen

De kern van Power Platform-governance bestaat uit drie pijlers: omgevingsstrategie (waar mag wat draaien?), Data Loss Prevention-beleid (welke connectoren mogen data uitwisselen?) en levenscyclusbeheer (eigenaarschap en ALM). Beschouw de `Default`-omgeving altijd als een beperkte persoonlijke productiviteitsruimte en nooit als productieomgeving voor afdelings- of bedrijfskritische applicaties.

| Omgevingstype | Doel en doelgroep | DLP-beleid | Beheer en ALM |
| --- | --- | --- | --- |
| Default (Standaard) | Persoonlijke productiviteit (eenvoudige M365-flows) | Strikt: alleen interne M365-connectoren, rest geblokkeerd | Automatisch opruimen bij vertrek maker |
| Developer / Sandbox | Leren, testen en prototypen door citizen developers | Gemiddeld: interne connectoren + goedgekeurde test-API's | Geen productiedata toegestaan |
| Productie (Afdeling / OTAP) | Gedeelde apps en kritieke werkstromen | Maatwerk per omgeving, alleen benodigde connectoren | Service Principal als eigenaar, transport via Solutions |

## Aanpak en sjabloon

Start met het inrichten van een strikt standaard DLP-beleid voor de `Default`-omgeving, zodat gegevens uit SharePoint of Exchange niet gecombineerd kunnen worden met sociale media, privémail of onbekende HTTP-endpoints. Implementeer vervolgens een lichtgewicht Center of Excellence (CoE) om zicht te krijgen op alle bestaande apps, flows en connectoren.

```text safe
Governance-sjabloon Microsoft Power Platform
1. Omgevingsstrategie:
   - Default-omgeving : Hernoemen naar 'Persoonlijke Productiviteit', streng DLP-beleid
   - Routing          : Nieuwe makers automatisch naar eigen Developer-omgeving (Environment Routing)
   - Kritieke apps    : Verplichte OTAP-straat (Ontwikkeling -> Test -> Productie) met Managed Solutions

2. DLP-connectorclassificatie (Default-omgeving):
   - Business      : SharePoint, Outlook, Teams, Planner, Forms, OneDrive, Approvals
   - Non-Business  : Leeg laten (voorkomt ongewenste kruisbestuiving)
   - Blocked       : Gmail, Dropbox, X/Twitter, HTTP, Custom Connectors, externe SQL-connectoren

3. Eigenaarschap en continuiteit:
   - Bedrijfskritische flows draaien onder een Service Account of Service Principal (geen persoon)
   - Minimaal 2 co-eigenaren voor elke gedeelde app met > 10 gebruikers
   - Kwartaalreview via CoE-dashboard op wees-apps (maker uit dienst) en ongebruikte flows
```

## Voorbeeld

Een middelgrote logistieke dienstverlener met 320 medewerkers ontdekt tijdens een audit dat er 145 Power Automate-flows en 38 Power Apps in de `Default`-omgeving draaien. Eén cruciale rittenregistratie-app draait op het persoonlijke account van een voormalig planner en stopt direct zodra zijn Entra ID-account wordt geblokkeerd. Het nieuwe ontwerp brengt controle terug zonder citizen developers af te remmen.

```text output
Herinrichting Power Platform LogistiekPlus (320 medewerkers):
- Inventarisatie : CoE Starter Kit uitgerold in aparte beheeromgeving
- Opschoning     : 64 ongebruikte testflows gearchiveerd; 6 kritieke apps gemigreerd naar Productie
- DLP-beleid     : 'Default-Strict' actief (alleen M365-connectoren toegestaan in Default)
- Kritieke apps  : Overgezet op Service Principal + aparte Productie-omgeving met Dataverse
- Aanvraagproces : Formulier voor nieuwe connectoren of eigen projectomgeving (SLA 2 werkdagen)

Resultaat:
- 0 bedrijfskritische apps nog afhankelijk van individuele gebruikersaccounts
- 100% inzicht in actieve connectoren en datastromen binnen het Power Platform
```

## Veelvoorkomende fouten

- **De Default-omgeving onbeheerd open laten staan**: alle medewerkers kunnen standaard apps en flows bouwen en delen in Default, waarna opschonen zonder bedrijfsverstoring lastig wordt.
- **Connectoren in 'Non-Business' laten staan zonder ze te blokkeren**: als een onveilige connector in Non-Business staat, kan een gebruiker nog steeds een losse flow bouwen die die connector gebruikt zonder deze met een Business-connector te combineren.
- **Productieflows koppelen aan persoonlijke accounts**: bij een wachtwoordwijziging, MFA-reset of uitdiensttreding van de maker vallen bedrijfsprocessen onverwacht stil.
- **Power Platform volledig blokkeren**: dit stopt nuttige automatisering en duwt afdelingen richting ongecontroleerde externe no-code SaaS-tools.

## Controle achteraf

- Controleer in het Power Platform Admin Center of een restrictief DLP-beleid actief is op de `Default`-omgeving en op alle nieuwe omgevingen (tenant-breed basisbeleid).
- Verifieer dat geen enkele bedrijfskritische app of flow afhankelijk is van één enkel persoonlijk gebruikersaccount.
- Controleer of het aanmaken van nieuwe productieomgevingen beperkt is tot Power Platform-beheerders.
- Plan een maandelijkse controle op wees-apps en connectoren met hoog risico via het CoE-overzicht.
---
id: ontwerp-email-archivering-journal-retentie
title: E-mailarchivering en wettelijke bewaarplicht ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Ontwerp voor juridisch houdbare e-mailarchivering met Purview-retentiebeleid, Litigation Hold en optionele journaling voor gereguleerde sectoren.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Exchange Online, Microsoft Purview, Compliance]
tags: [emailarchivering, retentie, bewaarplicht, journaling, purview, ediscovery, compliance, archiefwet]
wp: [P2-K1-W1, B1-K2-W2]
related: [data-classificatie-retentieplan, ontwerp-m365-backup-strategie-saas-risicos, ontwerp-m365-sensitivity-labels-purview, ontwerp-emailarchitectuur-m365-relay-beveiliging]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties in gereguleerde sectoren zoals de overheid (Archiefwet), financiële dienstverlening (Wft/AFM), zorg (WGBO) en accountancy hebben een wettelijke plicht om relevante e-mailcommunicatie gedurende een vastgestelde termijn ongewijzigd te bewaren en bij audits of geschillen reproduceerbaar op te leveren. Tegelijk eist de AVG dat persoonsgegevens niet langer worden bewaard dan noodzakelijk. Een goed archiveringsontwerp balanceert bewaarplicht en vernietigingsplicht.

## Ontwerpprincipes en afwegingen

Een veelgemaakte denkfout is dat een back-up of een Exchange Online Archive-mailbox automatisch voldoet aan wettelijke archiveringseisen. Een gewone archiefmailbox biedt alleen extra opslagruimte; de gebruiker kan daar nog steeds berichten uit verwijderen. Alleen een retentiebeleid met Preservation Lock of een onafhankelijk WORM-archief via journaling voorkomt manipulatie en voortijdige verwijdering.

| Mechanisme | Doel | Bescherming tegen verwijdering | Wanneer inzetten |
| --- | --- | --- | --- |
| Online Archive (In-Place) | Extra opslagruimte naast primaire mailbox | Geen (gebruiker kan verwijderen) | Voorkomen van volle mailboxen (> 50/100 GB) |
| Purview-retentiebeleid + Lock | Bewaren én automatisch vernietigen na termijn | Hoog (beheerder kan termijn niet verkorten bij Lock) | Standaard voor MKB, overheid, zorg en AVG-compliance |
| Litigation Hold / eDiscovery | Tijdelijk bevriezen bij juridisch geschil of onderzoek | Hoog (bewaart alle wijzigingen en verwijderingen) | Incidenteel bij arbeidsconflict, claim of toezichthouder |
| Externe Journaling (WORM) | Realtime kopie van alle mail naar onafhankelijk archief | Zeer hoog (buiten Microsoft-tenant) | Strikte financiële toezichthouders of hybride multi-mailplatform |

## Aanpak en sjabloon

Bepaal eerst samen met juridische zaken en de Functionaris Gegevensbescherming (FG) de geldende bewaartermijnen per type communicatie. Richt daarna in Microsoft Purview zowel de minimale bewaartermijn als de automatische verwijdering (disposition) in, zodat data niet eindeloos blijft liggen. Schakel Preservation Lock pas in nadat het beleid zorgvuldig is getest, omdat een vergrendeld beleid niet meer verkort of verwijderd kan worden.

```text safe
Ontwerpsjabloon E-mailarchivering & Retentie (Exchange Online + Purview)
1. Bewaartermijnen (voorbeeld gereguleerde dienstverlener):
   - Algemene mailboxen    : 7 jaar bewaren (fiscale/zakelijke plicht), daarna automatisch verwijderen
   - Specifieke HR-mail    : 2 jaar na uitdiensttreding (via retentielabel met event-based retentie)
   - Generieke nieuwsbrieven: Geen lange retentie; opschonen na 1 jaar

2. Technische inrichting Exchange Online:
   - Auto-expanding archive : Inschakelen voor mailboxen > 50 GB
   - Inactieve mailboxen    : Behouden via retentiebeleid bij uitdiensttreding (geen licentie nodig)
   - Litigation Hold        : Alleen op specifieke accounts bij juridisch verzoek (via eDiscovery Case)

3. Controle en zoekbaarheid:
   - Rolscheiding           : IT-beheerder mag geen mailboxinhoud lezen zonder eDiscovery-mandaat
   - Auditlogging           : Alle eDiscovery-zoekopdrachten en exports worden gelogd in Purview Audit
   - Preservation Lock      : Pas activeren na 30 dagen praktijkvalidatie van het retentiebeleid
```

## Voorbeeld

Een financieel advieskantoor met 85 medewerkers valt onder AFM-toezicht en moet klantadviezen en opdrachtbevestigingen per e-mail zeven jaar onveranderbaar bewaren, terwijl sollicitatiemails onder de AVG na vier weken verwijderd moeten worden. Met een gelaagd Purview-retentieontwerp en gescheiden eDiscovery-rollen voldoet het kantoor aantoonbaar aan beide eisen.

```text output
Archiveringsontwerp Financieel Adviesbureau Delta (85 medewerkers):
- Standaard retentiebeleid : 7 jaar bewaren voor alle adviseurs- en klantmailboxen -> daarna wissen
- Uitzondering mailbox     : sollicitaties@bedrijf.nl -> retentie 30 dagen, daarna automatisch wissen
- Uitdiensttreders         : Mailbox wordt automatisch 'Inactive Mailbox' zonder licentiekosten
- eDiscovery-rol           : Alleen Compliance Officer + 4-ogen goedkeuring door directie
- Preservation Lock        : Geactiveerd op het 7-jaarsbeleid na succesvolle testperiode

Auditresultaat:
- Verwijderde testmail uit 'Verwijderde items' binnen 4 minuten teruggevonden via Purview eDiscovery
- Sollicitatieberichten ouder dan 30 dagen aantoonbaar automatisch verwijderd
```

## Veelvoorkomende fouten

- **Back-up en archief door elkaar halen**: een back-up is bedoeld voor snel technisch herstel na een calamiteit, niet voor doorzoekbare wettelijke bewaarplicht of AVG-vernietigingstermijnen.
- **'Voor altijd bewaren' instellen uit voorzichtigheid**: dit is direct in strijd met het AVG-principe van opslagbeperking en verhoogt het risico bij een datalek.
- **Preservation Lock aanzetten op een verkeerd geconfigureerd beleid**: een foutief vergrendeld retentiebeleid kan zelfs door Microsoft Support niet worden ingekort of teruggedraaid.
- **Vergeten hoe uitdiensttreders worden afgehandeld**: als een retentiebeleid ontbreekt en de licentie wordt verwijderd, verdwijnt de mailbox na 30 dagen permanent inclusief wettelijk verplichte correspondentie.

## Controle achteraf

- Controleer of de bewaar- en vernietigingstermijnen schriftelijk zijn vastgesteld en goedgekeurd door de FG of juridisch adviseur.
- Test met een testmailbox of een verwijderd bericht via Purview eDiscovery volledig en ongewijzigd kan worden teruggevonden.
- Verifieer dat een uitdiensttreder onder retentiebeleid na intrekken van de licentie correct overgaat naar een `Inactive Mailbox`.
- Controleer de rolverdeling zodat reguliere IT-beheerders niet zonder registratie en mandaat in mailboxen kunnen zoeken.
---
id: ontwerp-fileserver-naar-sharepoint-migratieontwerp
title: Migratie van on-premises netwerkschijven naar SharePoint Online en Azure Files ontwerpen
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerp- en beslismodel om klassieke bestandsservers gestructureerd te migreren naar SharePoint Online, OneDrive en Azure Files zonder verouderde chaos mee te verhuizen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, SharePoint Online, Azure Files, Migratie]
tags: [fileserver, migratie, sharepoint, azure-files, onedrive, netwerkschijf, padlengte, opruimen]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-sharepoint-teams-informatiearchitectuur, ontwerp-referentiearchitectuur-hybride-ad-m365, ontwerp-migratie-email-onprem-naar-cloud-stappenplan, ontwerp-werkplekarchitectuur-modern-workplace]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het één-op-één kopiëren van een jarenoude netwerkschijf (zoals de G:- of S:-schijf) naar één grote SharePoint-bibliotheek is de snelste weg naar een mislukte migratie. Bestandsservers en SharePoint werken fundamenteel anders op het gebied van rechten, bestandstypen, padlengtes en applicatiekoppelingen. Een goed migratieontwerp bepaalt eerst welke data waar thuishoort, ruimt verouderde data op en splitst de overgang op in beheersbare golven.

## Ontwerpprincipes en afwegingen

Niet elk bestand op een fileserver hoort in SharePoint Online. SharePoint is geoptimaliseerd voor moderne kantoordocumenten en samenwerking, terwijl grote CAD-bestanden, lokale databases, scanmappen van printers en legacy-applicaties die een SMB-pad vereisen beter passen op Azure Files of een applicatieserver.

| Datatype op huidige fileserver | Beste doelplatform | Reden en aandachtspunt |
| --- | --- | --- |
| Persoonlijke homeschijven (H:-schijf) | OneDrive for Business | 1-op-1 eigenaarschap per gebruiker, directe Known Folder Move |
| Afdelings- en projectdocumenten (Office, PDF) | SharePoint Online / Teams | Versiebeheer, gelijktijdig bewerken en veilige toegang overal |
| Grote CAD/BIM-, video- of SMB-applicatiebestanden | Azure Files (SMB met Entra Kerberos) | Ondersteunt SMB-locking, grote bestanden en drive-mapping |
| Koud archief (> 5 jaar ongewijzigd) | Azure Blob Storage (Cool/Archive) of aparte archiefsite | Voorkomt dure SharePoint-opslagoverschrijding (per GB) |

Let streng op SharePoint-limieten: maximaal 400 tekens voor het volledige URL-pad, voorkom bibliotheken met meer dan 100.000 gesynchroniseerde items en blokkeer ongeschikte bestandstypen zoals `.pst`, `.ost` of lokale Access-databases.

## Aanpak en sjabloon

Doorloop altijd vier vaste fasen: inventariseren (met bijvoorbeeld de SharePoint Migration Assessment Tool), opschonen (ROT-analyse: Redundant, Obsolete, Trivial), herstructureren naar het doelontwerp en gefaseerd migreren per afdeling met een korte delta-synchronisatie tijdens de cutover.

```text safe
Migratieontwerp Fileserver -> SharePoint Online & Azure Files
Fase 1: Inventarisatie & Scan
- Breng per share in kaart: volume (GB), aantal bestanden, oudste/nieuwste wijziging
- Detecteer blokkades: paden > 250 tekens, verboden tekens, .pst-bestanden, verbroken ACL's

Fase 2: Opschonen & Doelmapping
- Verwijder of archiveer bestanden > 5 jaar niet aangeraakt (met akkoord data-eigenaar)
- Koppel elke overgebleven hoofdmap aan een doel: OneDrive / SharePoint-site / Azure Files

Fase 3: Piloot & Cutover per golf (per afdeling)
- T-14 dagen: Eerste bulk-kopie naar doelomgeving (oude schijf blijft leidend)
- T-3 dagen : Validatie van rechten en steekproef door afdelingsvertegenwoordigers
- Cutover   : Oude map op Read-Only -> laatste delta-migratie -> medewerkers werken in cloud
- T+30 dagen: Oude netwerkshare definitief uitschakelen na controle
```

## Voorbeeld

Een middelgroot bouw- en installatiebedrijf met 210 medewerkers heeft een on-premises fileserver met 4,8 TB aan data: 1,2 TB aan Office-documenten, 2,1 TB aan AutoCAD- en Revit-tekeningen en 1,5 TB aan oud archief van afgeronde projecten uit 2012-2020. Door de data te splitsen bespaart het bedrijf hoge SharePoint-opslagkosten en voorkomt het synchronisatieproblemen.

```text output
Doelarchitectuur Bouwbedrijf Vermeer (4,8 TB on-premises):
- 0,4 TB Persoonlijke H:-schijven  -> OneDrive for Business (210 gebruikers)
- 0,8 TB Afdelings- & projectdocs  -> 18 SharePoint-sites in 2 hubs (max. 45.000 items/site)
- 2,1 TB AutoCAD/Revit-projecten   -> Azure Files Premium (SMB-share via VPN/Entra Kerberos)
- 1,5 TB Afgeronde projecten <2021 -> Azure Blob Storage (Cool Tier, alleen-lezen archief)

Migratie-uitvoering:
- 4 migratiegolven (1 per week: Staf, Service, Projectleiding, Werkvoorbereiding)
- 340 te lange bestandspaden vooraf ingekort in overleg met projectleiders
- Cutover in weekend met 0 uur productieverlies op maandagochtend
```

## Veelvoorkomende fouten

- **Een lift-and-shift van de volledige schijf uitvoeren**: alle oude rommel, dubbele kopieën en diepe mapstructuren verhuizen mee, waardoor medewerkers direct klagen over SharePoint.
- **Alles in één enkele SharePoint-site plaatsen**: dit overschrijdt snel de weergave- en synchronisatielimieten en dwingt tot onbeheersbare rechten op mapniveau.
- **Vergeten om oude netwerkschijven op Read-Only te zetten bij de cutover**: medewerkers blijven uit gewoonte op beide plekken werken, waardoor er direct twee verschillende versies van documenten ontstaan.
- **SharePoint-opslagkosten onderschatten**: extra SharePoint-opslag is relatief duur per gigabyte; koud archief en grote mediabestanden horen daarom op goedkopere opslaglagen.

## Controle achteraf

- Vergelijk het aantal gemigreerde bestanden en eventuele foutlogboeken uit de migratietool (zoals Migration Manager) vóór vrijgave aan de afdeling.
- Controleer of de oude netwerkmap tijdens de cutover daadwerkelijk op alleen-lezen staat voor eindgebruikers.
- Verifieer met de data-eigenaar of de rechten op de nieuwe SharePoint-sites en Azure Files-shares overeenkomen met het doelontwerp.
- Controleer na twee weken het verbruik van de SharePoint-tenantopslag en de OneDrive-synchronisatiestatus op werkplekken.
---
id: ontwerp-digitale-werkplek-notificatie-focusbeleid
title: Communicatie- en kanaalstrategie ontwerpen voor IT en organisatie
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerp voor een heldere kanaalstrategie over e-mail, Teams-chat, ticketsysteem en statuspagina om notificatiemoeheid te verminderen en incidentafhandeling te versnellen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Microsoft Teams, Beheerprocessen, Digitale Werkplek]
tags: [kanaalstrategie, communicatie, notificaties, focusbeleid, statuspagina, itsm, teams, email]
wp: [P2-K1-W2, B1-K3-W1]
related: [ontwerp-intranet-kennisdeling-portaal, ontwerp-sharepoint-teams-informatiearchitectuur, ontwerp-telefonie-teams-voip-integratie, ontwerp-werkplekarchitectuur-modern-workplace]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In moderne digitale werkplekken lopen e-mail, Teams-chat, kanaalberichten, telefoontjes en storingsmeldingen vaak dwars door elkaar. Het gevolg is notificatiemoeheid, gemiste afspraken en IT-beheerders die via directe chatberichten worden overspoeld met ongeadministreerde storingen. Een expliciete communicatie- en kanaalstrategie bepaalt welk kanaal waarvoor wordt gebruikt, welke reactietijd daarbij hoort en hoe ongestoord werken wordt beschermd.

## Ontwerpprincipes en afwegingen

Het belangrijkste principe is het scheiden van synchrone (directe aandacht vereist) en asynchrone communicatie (antwoorden wanneer het uitkomt), en het strikt routeren van ondersteuningsvragen via het ITSM-ticketsysteem. Hoe korter de verwachte reactietijd, hoe hoger de drempel moet zijn om het kanaal te gebruiken.

| Kanaal | Type communicatie | Verwachte reactietijd | Wel gebruiken voor | Niet gebruiken voor |
| --- | --- | --- | --- | --- |
| Telefonie / P1-alarmlijn | Synchroon (urgent) | Direct | Ernstige storingen, calamiteiten, veiligheidsincidenten | Standaard aanvragen of korte vragen |
| Teams-chat (1-op-1) | Semi-synchroon | Binnen 2 tot 4 uur | Korte afstemming met directe collega's | IT-storingen melden, formele besluiten |
| Teams-kanaal | Asynchroon (team) | Binnen 1 werkdag | Projectupdates, teamoverleg, documentfeedback | Privézaken of urgente P1-incidenten |
| E-mail | Asynchroon (formeel) | Binnen 1 tot 2 werkdagen | Externe communicatie, formele bevestigingen | Lange interne discussies met 'Allen beantwoorden' |
| ITSM-portaal & Statuspagina | Gestructureerd (IT) | Conform SLA | Alle IT-meldingen, wijzigingsverzoeken, storingsupdates | Informele teamdiscussies |

## Aanpak en sjabloon

Stel een compacte kanaalkaart op (maximaal één pagina) die voor zowel medewerkers als IT-beheerders duidelijk maakt waar elk type bericht thuishoort. Richt daarnaast een publieke of interne IT-statuspagina in voor gepland onderhoud en grote storingen, zodat bij een uitval niet honderden medewerkers tegelijk de servicedesk bellen of chatten.

```text safe
Sjabloon Communicatie- & Kanaalbeleid (Digitale Werkplek)
1. Gouden regels voor medewerkers:
   - IT-vraag of storing? Altijd via het Serviceportaal (spoed/P1: telefonisch)
   - Geen IT-support via persoonlijke Teams-chat naar individuele beheerders
   - Gebruik '@kanaal' en '@team' spaarzaam (alleen bij actie voor het hele team)

2. Focus- en notificatieafspraken:
   - Status 'Niet storen' of 'Focus' in Teams wordt gerespecteerd door collega's
   - Standaard meldingen buiten werktijd uitgeschakeld (Stille uren in mobiele Teams/Outlook)
   - E-mail en chat zijn geen live-monitor: geef aan wanneer je een reactie verwacht

3. IT-communicatie bij verstoringen:
   - P1/P2-storing    : Binnen 15 min melding op Statuspagina + update elk uur
   - Gepland onderhoud: Minimaal 5 werkdagen vooraf op Statuspagina en Intranet
   - Afsluiting       : Korte terugkoppeling van oorzaak en herstel zonder technisch jargon
```

## Voorbeeld

Een regionale GGZ-instelling met 520 medewerkers merkte dat de 12 IT-beheerders gemiddeld 35 procent van hun werkdag verloren aan losse Teams-chatberichten en "even tussendoor"-vragen, waardoor projecten uitliepen en storingen niet geregistreerd werden. Met een nieuw kanaalbeleid, een vaste storingsstatuspagina en duidelijke focusafspraken keerde de rust terug.

```text output
Kanaalstrategie GGZ-instelling Horizon (520 medewerkers):
- Servicedesk-ingang : Selfserviceportaal (standaard) + spoednummer (alleen P1/P2)
- Chat-afspraak IT   : Beheerders verwijzen vriendelijk met standaardtekst naar portaal
- Statuspagina       : Gekoppeld aan intranet-startpagina en Teams-banner bij storingen
- Stille uren        : Standaard actief op werktelefoons tussen 18:00 en 08:00 uur

Meetbaar resultaat na 3 maanden:
- 68% daling in ongeadministreerde IT-verzoeken via persoonlijke Teams-chat
- 45% minder telefoontjes naar de servicedesk tijdens een grote applicatiestoring dankzij statuspagina
- Medewerkerstevredenheid over IT-communicatie gestegen van 6,4 naar 7,9
```

## Veelvoorkomende fouten

- **IT-beheerders zelf het beleid laten ondermijnen**: als één beheerder uit beleefdheid toch direct problemen oplost via Teams-chat, blijft de hele organisatie het ticketsysteem omzeilen.
- **Alleen bij storingen communiceren via e-mail**: als juist Exchange Online of het netwerk is verstoord, bereikt de storingsmelding niemand; een onafhankelijke statuspagina voorkomt dit.
- **Geen onderscheid maken tussen urgent en belangrijk**: zonder duidelijke afspraken krijgt elk bericht een uitroepteken of `@iedereen`, waardoor echte prioriteiten ondersneeuwen.
- **Beleid eenmalig mailen zonder onboarding en voorbeeldgedrag**: een kanaalstrategie werkt pas als leidinggevenden het zelf naleven en nieuwe medewerkers de kanaalkaart direct bij indiensttreding krijgen.

## Controle achteraf

- Controleer of de één-pagina kanaalkaart vindbaar op het intranet staat en onderdeel is van de onboarding voor nieuwe medewerkers.
- Test of de IT-statuspagina ook bereikbaar is via een mobiel netwerk (4G/5G) wanneer het interne bedrijfsnetwerk of Microsoft 365 niet beschikbaar is.
- Meet maandelijks het percentage meldingen dat via het formele portaal binnenkomt ten opzichte van informele kanalen.
- Evalueer na drie maanden met zowel servicedesk als eindgebruikers of de notificatiedruk merkbaar is afgenomen.
