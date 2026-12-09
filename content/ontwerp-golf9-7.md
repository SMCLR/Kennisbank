---
id: ontwerp-modern-workplace-co-management-overgang
title: Overgang van on-premises SCCM/GPO naar Intune en co-management ontwerpen
category: ontwerp
subcategory: Cloudontwerp
description: Gefaseerde migratiearchitectuur om werkplekbeheer veilig over te zetten van SCCM en Group Policy naar Microsoft Intune via co-management en cloud-native inrichting.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloudontwerp, Endpointbeheer]
tags: [co-management, intune, sccm, gpo, modern-workplace, entra-id, autopilot, migratie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-zero-touch-deployment-windows-linux-fleet, ontwerp-endpoint-patch-ring-compliance-doelen, ontwerp-applicatie-packaging-standaard-uitrol]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties beheren Windows-werkplekken historisch via Active Directory, Group Policy Objects (GPO) en Microsoft Configuration Manager (SCCM/MECM). Die aanpak vereist een constante VPN- of kantoorverbinding voor beleid en updates. Door een gestructureerde overgang naar Microsoft Intune via co-management te ontwerpen, verschuif je workloads gecontroleerd naar de cloud zonder werkplekken direct opnieuw te hoeven installeren.

## Ontwerpprincipes en afwegingen

Bij een overgang van on-premises naar cloud-native werkplekbeheer kies je tussen drie hoofdpaden: Hybrid Entra ID Join met co-management als tussenstap, directe herbouw met Entra ID Join (cloud-native) voor nieuwe laptops, of een parallelle migratie per afdeling. Co-management maakt het mogelijk om per workload (zoals Windows Update, Compliance en Endpoint Protection) de autoriteit via schuifregelaars (sliders) van SCCM naar Intune te verplaatsen.

| Migratiefase | Beheerautoriteit | Identiteit en beleid | Geschikt voor |
| --- | --- | --- | --- |
| Traditioneel (SCCM + GPO) | Volledig on-premises | Active Directory + GPO | Legacy werkplekken met sterke AD-afhankelijkheid |
| Co-management (Pilot) | SCCM + geselecteerde Intune-workloads | Hybrid Entra ID Join + GPO-analyse | Bestaande vloot tijdens gefaseerde overgang |
| Co-management (Intune-primair) | Intune voor updates, compliance, apps | Hybrid Entra ID Join + Settings Catalog | Organisaties met nog enkele legacy SCCM-pakketten |
| Cloud-native (Modern Workplace) | Volledig Intune + Autopilot | Entra ID Join + Cloud Kerberos Trust | Alle nieuwe hardware en heruitgegeven laptops |

Een belangrijk ontwerpprincipe is dat je GPO's niet blind 1-op-1 kopieert. Gebruik Group Policy Analytics om verouderde instellingen, netwerkschijf-mappings en oude IE-regels uit te faseren. Voor toegang tot resterende on-premises file- of printservers op Entra-joined apparaten ontwerp je Cloud Kerberos Trust in plaats van Hybrid Entra ID Join af te dwingen voor nieuwe apparaten.

## Aanpak en sjabloon

Deel de overgang op in vier duidelijke fasen met meetbare overgangscriteria (exit-criteria) voordat een volgende workload-slider opschuift. Start altijd met een kleine pilotgroep van IT-beheerders en key-users voordat de hele organisatie overgaat.

```text safe
Migratieplan Co-management naar Cloud-Native (ontwerpsjabloon)
1. Voorbereiding en inventarisatie:
   - Inventariseer alle actieve GPO's met Group Policy Analytics (categoriseer: Behouden / Vervangen / Uitfaseren)
   - Koppel SCCM aan Intune via Cloud Attach (Tenant Attach + Co-management)
   - Richt Entra ID Connect in voor Hybrid Join van bestaande vloot
2. Workload-volgorde (sliders in SCCM):
   - Golf 1: Compliance Policies + Endpoint Protection (Defender/BitLocker)
   - Golf 2: Windows Update Policies (WUfB-ringen in Intune)
   - Golf 3: Device Configuration (Settings Catalog, GPO-vervangers)
   - Golf 4: Client Apps (Win32-pakketten via Intune Company Portal)
3. Nieuwe instroom direct cloud-native:
   - Alle nieuwe en heruitgegeven laptops via Windows Autopilot (Entra ID Join)
   - On-premises toegang via Cloud Kerberos Trust (geen nieuwe Hybrid Join)
4. Uitfasering legacy:
   - Verwijder conflicterende GPO's zodra Intune-beleid aantoonbaar actief is
   - Ontmantel SCCM-distributiepunten wanneer >95% van de vloot cloud-native is
```

## Voorbeeld

Een Nederlandse gemeente met 650 medewerkers gebruikt SCCM en 140 historische GPO's. De IT-architect ontwerpt een 12-maandenplan: bestaande laptops blijven tijdelijk Hybrid Entra-joined met co-management, terwijl alle 180 vervangende laptops in dat jaar direct Entra-joined via Windows Autopilot worden uitgeleverd.

```text output
Migratieoverzicht Gemeente (650 werkplekken):
- GPO-opschoning: 140 GPO's geanalyseerd -> 58 vervallen, 64 naar Intune Settings Catalog, 18 tijdelijk behouden
- Maand 1-3  : Cloud Attach actief, Pilotgroep (35 laptops) op Intune Compliance & Windows Update
- Maand 4-6  : Alle 650 laptops over op Intune voor Endpoint Protection, Compliance en WUfB
- Maand 7-9  : 30 kernapplicaties herverpakt naar Intune Win32; Client Apps slider naar Pilot Intune
- Maand 10-12: Nieuwe hardware (180 stuks) 100% Entra-joined met Cloud Kerberos Trust naar fileserver
Resultaat: VPN-afhankelijkheid voor patches en beleid daalt van 100% naar 0% voor 40% van de vloot in jaar 1.
```

## Veelvoorkomende fouten

- **GPO's en Intune-beleid gelijktijdig op dezelfde instelling laten draaien**: zonder duidelijke overdracht ontstaan beleidsconflicten (tattooed settings) waarbij Windows onvoorspelbaar gedrag vertoont.
- **Nieuwe laptops blijven uitleveren als Hybrid Entra ID Join**: hierdoor blijft een lijnzicht-afhankelijkheid op de on-premises domeincontroller tijdens Autopilot bestaan en schuif je het moderniseringsprobleem vooruit.
- **Alle co-management workloads tegelijk omschuiven**: bij een fout in compliance, updates of app-distributie is niet meer te herleiden welke wijziging de verstoring veroorzaakte.
- **Verouderde SCCM-applicaties zonder opschoning overzetten**: tientallen niet-gebruikte of verouderde pakketten migreren naar Intune vervuilt de nieuwe omgeving vanaf dag één.

## Controle achteraf

- Controleer of voor elke gemigreerde workload in SCCM een heldere pilotcollectie en rollback-procedure is vastgelegd.
- Verifieer via het Intune-portaal dat beleidsconflicten (`Conflict` of `Error`) bij gemigreerde instellingen op nul staan voordat de bijbehorende GPO wordt ontkoppeld.
- Test op een volledig Entra-joined proeflaptop of on-premises bestandsdeling en printers werken via Cloud Kerberos Trust zonder domeinlidmaatschap.
- Leg de einddatum voor uitfasering van SCCM-infrastructuur en resterende GPO's vast in de IT-roadmap.
---
id: ontwerp-vdi-vs-daas-avd-citrix-keuze
title: VDI on-premises versus DaaS (Azure Virtual Desktop / Citrix Cloud) afwegen
category: ontwerp
subcategory: Cloudontwerp
description: Besliskader en kosten-batenvergelijking om een onderbouwde architectuurkeuze te maken tussen lokale VDI, Azure Virtual Desktop en Citrix DaaS.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloudontwerp, Virtualisatie]
tags: [vdi, daas, avd, citrix, virtual-desktop, cloudkosten, multisessie, architectuur]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-byod-cope-cyod-toestelbeleid, ontwerp-hardware-standaardisatie-profielen, ontwerp-kiosk-gedeelde-werkplekken-zorg-retail]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele werkplekken zijn onmisbaar wanneer gevoelige data het datacenter niet mag verlaten, wanneer zware grafische applicaties centraal moeten draaien of wanneer tijdelijke krachten en BYOD-gebruikers veilig toegang nodig hebben. Met een gestructureerde afweging tussen on-premises VDI en cloudgebaseerde Desktop-as-a-Service (DaaS) zoals Azure Virtual Desktop (AVD) of Citrix DaaS voorkom je onverwachte cloudkosten en prestatieproblemen.

## Ontwerpprincipes en afwegingen

De keuze tussen on-premises VDI, native AVD en Citrix DaaS (eventueel bovenop Azure of on-premises hypervisors) hangt sterk af van gebruikersprofielen, piekbelasting, bestaande licenties (zoals Microsoft 365 E3/E5) en de locatie van backend-applicaties en databases (data gravity).

| Criterium | On-premises VDI (Citrix / Omnissa) | Azure Virtual Desktop (AVD) | Citrix DaaS (hybride / cloud) |
| --- | --- | --- | --- |
| Kostenmodel | Hoge CapEx (servers, storage, licenties) | OpEx (pay-as-you-go + autoscale) | OpEx (Citrix-licentie + cloud of eigen infra) |
| Schaalbaarheid | Beperkt door fysieke cluster-capaciteit | Elastisch per uur/piekmoment | Elastisch, ook hybride met eigen datacenter |
| Windows 11 Multi-session | Niet ondersteund (alleen Windows Server) | Volledig ondersteund | Ondersteund bij Azure-hosting |
| Protocol & randapparatuur | Zeer sterk (HDX/Blast, USB, dictatie) | Goed (RDP Shortpath, Teams media opt.) | Zeer sterk (HDX voor zorg/CAD/lage bandbreedte) |
| Beheerlast controlelaag | Hoog (brokers, gateways, SQL zelf beheren) | Laag (Microsoft beheert controlelaag) | Laag voor controlelaag, zelf beheer op workloads |

Een cruciale factor in de totale kosten (TCO) is het gebruikspatroon. Draaien virtuele werkplekken 24/7 met constante bezetting en staan de databases al in een eigen datacenter, dan kan on-premises VDI goedkoper uitvallen. Bij kantooruren (bijvoorbeeld 45 uur per week), seizoenspieken of snelle groei wint DaaS met agressieve autoscaling (session hosts buiten werktijd uitschakelen).

## Aanpak en sjabloon

Beoordeel voor elke gebruikersgroep eerst of een virtuele werkplek überhaupt nodig is, of dat een moderne beheerde laptop met SaaS/webapplicaties volstaat. Werk daarna voor de overblijvende doelgroepen een beslismodel en capaciteitsraming uit.

```text safe
Keuzematrix en dimensionering VDI vs DaaS (ontwerpsjabloon)
1. Bepaal noodzaak virtuele werkplek per doelgroep:
   - Data-residentie / EPD / financiele legacy app -> Virtuele werkplek nodig
   - Moderne SaaS / Microsoft 365 zonder lokale data-eis -> Lokale laptop (Intune)
2. Classificeer werkbelasting:
   - Taakwerker (kantoor/administratie): 4-6 gebruikers per vCPU (Multi-session)
   - Kenniswerker (Teams, Office, ERP) : 2-4 gebruikers per vCPU (Multi-session)
   - Zware gebruiker (CAD / GIS / GPU) : Dedicated (1-op-1) host met vGPU
3. Controleer data-nabijheid (latency):
   - Backend-database on-premises en >15 ms naar Azure -> Overweeg hybride VDI of verplaats backend
   - Backend in Azure / SaaS -> AVD in zelfde Azure-regio (bijv. West Europe)
4. Reken kosten door over 36 maanden:
   - On-prem: Hardware + storage + hypervisor + VDI-licenties + stroom/koeling + beheeruren
   - DaaS   : Compute (met autoscale + Reserved Instances) + FSLogix storage + egress + licenties
```

## Voorbeeld

Een middelgroot accountantskantoor (220 medewerkers) heeft 140 vaste kantoorwerkers en een seizoenspiek van 60 extra stagiairs en tijdelijke controleurs tussen januari en april. De boekhoudsoftware draait al in Azure West Europe en de organisatie heeft Microsoft 365 Business Premium-licenties.

```text output
Afweging Accountantskantoor (220 gebruikers, 60 seizoenspiek):
- Optie A (On-premises VDI):
  Investering 3 jaar: EUR 185.000 (3 hosts, SAN-uitbreiding, VDI-licenties, 24/7 beheer)
  Nadeel: Hardware moet gedimensioneerd worden op 280 piekgebruikers, 8 maanden per jaar overcapaciteit.
- Optie B (Azure Virtual Desktop met Autoscale + Windows 11 Multi-session):
  AVD-licentierecht al inbegrepen in Microsoft 365 Business Premium.
  10x D8s_v5 hosts (basis) + 4x piekhosts (alleen jan-apr, 07:30-19:00 actief).
  FSLogix-profielen op Azure Files Premium (1,5 TB).
  Totale kosten 3 jaar (incl. 1-jaar Reserved Instances voor basis): EUR 128.000.

Architectuurbesluit: Keuze voor AVD met RDP Shortpath en automatische schaling.
```

## Veelvoorkomende fouten

- **DaaS-kosten berekenen zonder autoscaling**: wanneer Azure-VM's 24/7 blijven aanstaan in plaats van 50 uur per week, valt DaaS al snel twee tot drie keer duurder uit dan begroot.
- **Data gravity negeren**: een virtuele desktop in de cloud plaatsen terwijl een spraakzame legacy-database on-premises blijft staan, veroorzaakt hoge latentie en klachten over trage applicaties.
- **Profielopslag (FSLogix) onderschatten**: te lage IOPS op de opslag voor gebruikersprofielen leidt tot inlogtijden van minuten tijdens de ochtendpiek (login storm) rond 08:30 uur.
- **Microsoft Teams en media-optimalisatie vergeten**: zonder WebRTC/media-omleiding loopt al het audio- en videoverkeer via het datacenter, wat de CPU van session hosts direct overbelast.

## Controle achteraf

- Controleer of de 3-jaars TCO-berekening zowel licenties, storage-IOPS, back-up als beheeruren meeneemt.
- Verifieer de netwerklatentie tussen de geplande VDI/DaaS-hosts en de belangrijkste applicatie- en databaseservers (streefwaarde onder 15 ms).
- Valideer met een pilot van 10 tot 15 echte gebruikers of randapparatuur (scanners, smartcards, headsets, meerdere monitoren) foutloos werkt.
- Leg de schaalregels (starttijd, stoptijd, minimale capaciteit en maximale kostenlimiet/budgetalert) vast in het ontwerp.
---
id: ontwerp-kiosk-gedeelde-werkplekken-zorg-retail
title: Gedeelde en kiosk-werkplekken ontwerpen voor zorg, onderwijs en magazijn
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpkader voor veilige, snel wisselende gedeelde werkplekken en single/multi-app kiosks met automatische sessie-opschoning en snelle authenticatie.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Endpointbeheer, Security]
tags: [kiosk, shared-pc, zorg, onderwijs, magazijn, tap-and-go, single-app, profielopschoning]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-endpoint-security-lagen-edr-bitlocker-mfa, ontwerp-vdi-vs-daas-avd-citrix-keuze, ontwerp-hardware-standaardisatie-profielen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zorginstellingen, scholen, winkels en magazijnen werken tientallen medewerkers of bezoekers per week op hetzelfde apparaat. Een standaard persoonlijke kantoorlaptop-inrichting faalt hier door trage aanmeldingen, vollopende schijven met gebruikersprofielen en privacyrisico's als iemand vergeet uit te loggen. Een gericht ontwerp voor gedeelde en kiosk-werkplekken combineert snelle toegang met strenge isolatie en automatische opschoning.

## Ontwerpprincipes en afwegingen

Bij gedeelde werkplekken maak je eerst onderscheid tussen drie modellen: een anonieme single-app kiosk (bijvoorbeeld een aanmeldzuil), een multi-app kiosk met beperkte menukeuze (winkelbalie of magazijnterminal) en een gedeelde pc met persoonlijke aanmelding (verpleegpost of klaslokaal).

| Werkplektype | Authenticatie | Profiel- en databeheer | Typische toepassing |
| --- | --- | --- | --- |
| Single-app kiosk | Automatische aanmelding (kiosk-account) | Geen lokale opslag, browser in InPrivate-modus | Aanmeldzuil ziekenhuis, receptiescherm, narrowcasting |
| Multi-app kiosk | Gedeeld of persoonlijk dienstaccount | Beperkt startmenu, alleen toegestane apps | Magazijn-paktafel, winkelkassa, uitleenbalie |
| Gedeelde pc (Shared PC mode) | Persoonlijk account (bijv. NFC-pas / FIDO2 / PIN) | Automatische profielverwijdering bij schijfdrempel/leeftijd | Verpleegpost (COW), docentenkamer, computerlokaal |

In de zorg en retail is wisseltijd cruciaal: als inloggen met wachtwoord en MFA-app 45 seconden duurt, gaan medewerkers wachtwoorden delen of ingelogd blijven. Ontwerp daarom voor snelle, persoonlijke authenticatie zoals een RFID/NFC-badge in combinatie met FIDO2-sleutel of korte pincode (tap-and-go), gecombineerd met een korte inactiviteitstime-out (bijvoorbeeld 2 tot 5 minuten schermvergrendeling).

## Aanpak en sjabloon

Richt gedeelde apparaten in via een apart apparaatprofiel in MDM (zoals Windows Shared PC-modus of Assigned Access in Intune) en zorg dat ze los staan van persoonlijke werkplekken qua compliance en gebruikersdata.

```text safe
Ontwerpsjabloon Gedeelde & Kiosk-werkplek
1. Apparaatprofiel en lockdown:
   - Modus: Assigned Access (Single/Multi-app) of Shared PC Mode (Entra ID Join)
   - Uitschakelen: OneDrive KFM sync op gedeelde pc's (voorkom volle schijf; gebruik web-apps)
   - Beperkingen: Geen USB-opslag, geen toegang tot Configuratiescherm/PowerShell/CMD
2. Authenticatie en sessiebeheer:
   - Persoonlijke login verplicht bij toegang tot persoons- of patientgegevens (NEN 7510 / AVG)
   - Snelle login: NFC-badge / FIDO2-token + 4-6 cijferige PIN
   - Automatisch vergrendelen na 3 minuten inactiviteit; automatische afmelding na 15 minuten
3. Opschoning en onderhoud:
   - Shared PC Account Management: verwijder inactieve profielen > 14 dagen of bij < 25% vrije schijfruimte
   - Onderhoudsvenster (updates/herstart): dagelijks tussen 03:00 en 05:00 uur (of buiten diensttijden)
4. Netwerk en fysieke beveiliging:
   - Plaats kiosk/balie-pc's in apart VLAN met alleen toegang tot benodigde applicatieservers
   - Fysieke vergrendeling (Kensington/VESA-behuizing) en privacyfilter op schermen in publieke ruimte
```

## Voorbeeld

Een regionale verpleeghuisorganisatie richt 45 mobiele zorgkarren (Computer on Wheels, COW) in op afdelingen en 6 aanmeldzuilen bij de hoofdingangen. De zorgmedewerkers werken met een webbased Elektronisch Cliëntendossier (ECD).

```text output
Ontwerpuitwerking Zorginstelling:
1. 45x Mobiele Zorgkar (Shared PC Mode):
   - Inloggen via personeelspas (FIDO2/NFC) + PIN -> aanmeldtijd < 8 seconden
   - Edge opent automatisch op het ECD-portaal; bestanden worden niet lokaal opgeslagen
   - Schermvergrendeling na 2 minuten; sessie-uitlog na 10 minuten
   - Profielopschoning actief zodra vrije schijfruimte onder 30% zakt
   - Power-beheer: slaapstand uitgeschakeld op accu tijdens dienst, directe wake-up

2. 6x Aanmeldzuil (Single-App Kiosk):
   - Windows Assigned Access met Microsoft Edge Kiosk (public browsing, reset na 2 min inactiviteit)
   - Apart Kiosk-VLAN: uitsluitend HTTPS (443) naar het bezoekersregistratieportaal
   - Geen fysieke toetsenbordpoort toegankelijk; BIOS/UEFI vergrendeld met wachtwoord
```

## Veelvoorkomende fouten

- **OneDrive-synchronisatie inschakelen op gedeelde werkplekken**: elke medewerker die inlogt synchroniseert gigabytes aan bestanden naar de lokale schijf, waardoor de SSD binnen enkele weken volledig volloopt.
- **Generieke afdelingsaccounts gebruiken voor toegang tot gevoelige systemen**: hierdoor is niet meer herleidbaar wie patiënt- of klantgegevens heeft ingezien, wat direct in strijd is met de AVG en NEN 7510.
- **Geen apart onderhoudsvenster instellen voor 24/7-omgevingen**: automatische herstarts voor Windows-updates midden tijdens een medicatieronde of piekuur in het magazijn verstoren het primaire proces.
- **BIOS en USB-poorten niet dichtzetten op publieke kiosks**: een kwaadwillende bezoeker kan met een USB-stick of toetsenbordcombinatie uit de kiosk-omgeving breken.

## Controle achteraf

- Test de volledige inlog-, wissel- en uitlogcyclus met twee verschillende testgebruikers en meet of de wisseltijd binnen de gestelde norm valt.
- Verifieer dat bestanden die gebruiker A op het bureaublad of in Downloads achterlaat niet toegankelijk zijn voor gebruiker B en automatisch worden opgeruimd.
- Controleer op een kiosk-apparaat of toetscombinaties zoals `Ctrl+Alt+Del`, `Alt+Tab` en `Win+R` geblokkeerd zijn en of het apparaat na een stroomonderbreking vanzelf terugkeert in de kiosk-app.
- Bevestig dat het firewallbeleid van het kiosk-VLAN al het overige interne netwerkverkeer blokkeert.
---
id: ontwerp-vergaderruimtes-teams-rooms-av-ontwerp
title: Hybride vergaderruimtes (Microsoft Teams Rooms / AV) en netwerkeisen ontwerpen
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktische ontwerprichtlijnen voor hybride vergaderruimtes met Microsoft Teams Rooms, ruimtecategorieen, AV-componenten, QoS-netwerkeisen en resource-accounts.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Unified Communications]
tags: [teams-rooms, mtr, vergaderruimtes, av-ontwerp, qos, hybride-werken, audio-video, netwerk]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-telefonie-teams-voip-integratie, ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-hardware-standaardisatie-profielen, ontwerp-accessibility-digitale-toegankelijkheid-wcag]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Slecht functionerende vergaderruimtes — met echo, haperend beeld, losse HDMI-kabels en ingewikkelde afstandsbedieningen — zorgen voor grote frustratie bij hybride vergaderen. Door vergaderruimtes te standaardiseren in vaste ruimtecategorieën op basis van gecertificeerde Microsoft Teams Rooms (MTR)-hardware en vooraf de netwerk-, identiteits- en akoestiekeisen te ontwerpen, start elke vergadering met één druk op de knop.

## Ontwerpprincipes en afwegingen

Een stabiel vergaderruimte-ontwerp rust op vier pijlers: gecertificeerde ruimte-apparatuur (Android of Windows MTR), een bekabelde netwerkaansluiting met Quality of Service (QoS), een dedicated Exchange/Teams-resourceaccount zonder MFA-blokkade op het apparaat, en goede ruimte-akoestiek. Standaardiseer op maximaal drie ruimtegroottes om beheer en reserveonderdelen beheersbaar te houden.

| Ruimtecategorie | Personen & afmeting | Aanbevolen AV-opstelling | Netwerk & aansluiting |
| --- | --- | --- | --- |
| Klein (Huddle room) | 2 tot 5 pers. (< 15 m2) | All-in-one videobar (MTR op Android) + 55" display | 1x PoE+ voor touchpanel, 1x bekabeld LAN (1 Gbps) |
| Middelgroot (Standaard) | 6 tot 10 pers. (15-30 m2) | Videobar + extra tafelmicrofoon + 65-75" display | 2x bekabeld LAN (MTR + touch), optioneel HDMI ingest |
| Groot (Boardroom) | 11 tot 20 pers. (> 30 m2) | MTR op Windows + dubbele 75-85" displays + plafondmicrofoons (DSP) + PTZ-camera's | Dedicated AV-VLAN + Dante-audio indien DSP, 2x LAN |

Kies bewust tussen MTR op Android (snelle uitrol, lagere kosten, minder OS-onderhoud, ideaal voor klein/middel) en MTR op Windows (grotere flexibiliteit voor complexe AV-integraties, dubbele schermen, HDMI-ingest en externe DSP's). Zet vergaderruimtes altijd op bekabeld ethernet en nooit op het reguliere wifi-netwerk.

## Aanpak en sjabloon

Werk het ontwerp uit op zowel fysiek (ruimte/AV) als logisch (netwerk/Entra ID/beheer) niveau voordat een AV-leverancier gaat installeren.

```text safe
Ontwerpchecklist Microsoft Teams Rooms (MTR)
1. Identiteit en licenties (Entra ID / Exchange):
   - Maak per ruimte een Resource Mailbox (Room) met Teams Rooms Pro-licentie
   - Wachtwoordbeleid: geen wachtwoordverloop op MTR-account
   - Conditional Access: sluit MTR-accounts uit van interactieve MFA; eis compliant device + trusted location
2. Netwerk en Quality of Service (QoS):
   - Bekabeld Ethernet in dedicated AV/MTR-VLAN (geen proxy/SSL-inspectie op Teams media-IP's)
   - Bandbreedte per actieve 1080p-vergadering: reken op 4 tot 6 Mbps up/down
   - DSCP-markering: Audio = EF (46), Video = AF41 (34), Sharing = AF21 (18)
   - Open UDP-poorten 3478-3481 direct naar Microsoft 365 (geen omleiding via VPN)
3. Ruimte, akoestiek en bekabeling:
   - Vermijd glaswanden zonder akoestische panelen tegenover de microfoon (voorkomt galm)
   - Camera op ooghoogte (ca. 110-125 cm), geen fel tegenlicht achter de sprekers
   - Voorzie een duidelijke korte gebruiksinstructie (QR of kaartje) op tafel
4. Beheer en monitoring:
   - Monitor gezondheid (camera, microfoon, scherm, updates) via Teams Rooms Pro Management Portal
```

## Voorbeeld

Een adviesbureau met twee verdiepingen richt 8 vergaderruimtes opnieuw in: 5 kleine ruimtes, 2 middelgrote ruimtes en 1 grote directiekamer. De IT-architect legt de netwerk- en identiteitseisen vast voordat de AV-installateur de apparatuur levert.

```text output
Ontwerpoverzicht Vergaderruimtes Adviesbureau:
- Standaardisatie:
  5x Klein (4 pers.)      : MTR-Android videobar + 55" scherm + tafel-touchcontroller
  2x Middel (8 pers.)     : MTR-Android videobar + 1 uitbreidingsmicrofoon + 75" scherm
  1x Groot (16 pers.)     : MTR-Windows + plafondmicrofoon + 2x 75" scherm + 2x PTZ-camera
- Netwerk (VLAN 45 - AV-MTR):
  Directe internetuitbraak voor Teams-media (UDP 3478-3481), SSL-inspectie uitgesloten
  QoS op access-switches en firewall geactiveerd (DSCP 46/34/18)
  Piekbandbreedte bij 8 gelijktijdige sessies: 8 x 6 Mbps = 48 Mbps gereserveerd
- Beheer:
  Alle 8 ruimtes in Teams Rooms Pro Portal met automatische alert bij losgeraakte camera of offline status.
```

## Veelvoorkomende fouten

- **SSL-inspectie of webproxy toepassen op Microsoft Teams-verkeer**: het openbreken van real-time audio- en videostreams veroorzaakt direct jitter, vertraging en wegvallende verbindingen.
- **Conditional Access met gebruikers-MFA toepassen op ruimte-accounts**: een vergaderruimte kan geen authenticator-app goedkeuren, waardoor het systeem uitgelogd raakt en onbruikbaar wordt.
- **Akoestiek en verlichting over het hoofd zien**: een dure 4K-camera en microfoon klinken nog steeds onverstaanbaar in een ruimte met alleen glas, beton en een harde tafel.
- **Geen monitoring op aangesloten randapparatuur inrichten**: een losgetrokken HDMI- of USB-kabel wordt pas ontdekt als een belangrijke vergadering al is begonnen.

## Controle achteraf

- Voer per ruimte een proefvergadering uit met zowel interne als externe deelnemers en controleer spraakverstaanbaarheid achterin de ruimte, camera-framing en schermdelen.
- Verifieer in de firewall- en switchlogs dat Teams-media via UDP (niet teruggevallen op TCP) loopt en de juiste DSCP-markeringen behoudt.
- Controleer in het Teams Rooms Pro Management Portal of alle randapparatuur (scherm, camera, microfoon, luidspreker) groen rapporteert en alerts bij de servicedesk binnenkomen.
- Test het gedrag na een stroomherstart: de ruimte moet zonder handmatige login binnen drie minuten weer gebruiksklaar zijn.
---
id: ontwerp-mac-linux-endpoints-enterprise-beheer
title: macOS- en Linux-endpoints opnemen in een overwegend Windows-werkplekontwerp
category: ontwerp
subcategory: Architectuur
description: Architectuurrichtlijnen om macOS- en Linux-werkstations veilig, compliant en schaalbaar te integreren in een Windows-georienteerde enterprise-omgeving.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Endpointbeheer, Security]
tags: [macos, linux, endpoints, mdm, abm, platform-sso, filevault, luks]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-zero-touch-deployment-windows-linux-fleet, ontwerp-endpoint-security-lagen-edr-bitlocker-mfa, ontwerp-byod-cope-cyod-toestelbeleid, ontwerp-applicatie-packaging-standaard-uitrol]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel Nederlandse organisaties bestaat 85 tot 95 procent van de werkplekken uit Windows, terwijl ontwikkelaars, ontwerpers, datawetenschappers of directieleden werken op macOS of Linux. Als deze apparaten buiten het centrale beheer vallen, ontstaan blinde vlekken voor patching, schijfversleuteling en incident response. Met een doordacht multi-OS werkplekontwerp breng je macOS en Linux onder dezelfde security- en compliancenormen als Windows, zonder de productiviteit van de gebruiker te breken.

## Ontwerpprincipes en afwegingen

Het belangrijkste principe is beleidsgelijkheid op uitkomst, niet op techniek. Je dwingt voor alle besturingssystemen dezelfde beveiligingsdoelen af — schijfversleuteling, EDR-bescherming, tijdige OS-updates, firewall en geen permanent beheerdersrecht — maar gebruikt per platform het eigen native mechanisme.

| Beveiligingsdomein | Windows-standaard | macOS-equivalent | Linux-equivalent (Ubuntu/RHEL) |
| --- | --- | --- | --- |
| Zero-touch inschrijving | Windows Autopilot | Apple Business Manager (ABM) + MDM | Cloud-init / Ansible + MDM-registratie |
| Identiteit en SSO | Entra ID Join | Platform SSO (Entra ID / Kerberos) | Entra ID via Intune Broker / SSSD / OIDC |
| Schijfversleuteling | BitLocker (sleutel in Entra/Intune) | FileVault 2 (herstelcode in MDM) | LUKS2 (sleutelbeheer via MDM/kluis) |
| MDM en compliance | Microsoft Intune | Intune (basis) of Jamf Pro + Intune-koppeling | Intune (Ubuntu/RHEL) of Ansible + Fleet/osquery |
| Privilegebeheer | EPM / LAPS (geen standaard admin) | Privileges / Admin-on-demand via MDM | Sudo-beleid met tijdelijke verhoging + logging |

Voor macOS is de keuze tussen direct beheer in Microsoft Intune versus een gespecialiseerde MDM (zoals Jamf Pro of Kandji) met Conditional Access-koppeling naar Intune vooral een schaal- en complexiteitsvraag. Onder circa 50 tot 100 Macs volstaat Intune met ABM en Platform SSO vaak prima; bij grotere aantallen of zware creatieve workflows biedt een gespecialiseerde Mac-MDM diepere automatisering. Voor Linux is het essentieel om op maximaal één of twee ondersteunde distributies (bijvoorbeeld Ubuntu LTS) te standaardiseren.

## Aanpak en sjabloon

Leg in het werkplekontwerp expliciet vast welke OS-versies ondersteund worden, hoe de inkoop- en inschrijfketen loopt en welke ondersteuning de servicedesk biedt.

```text safe
Multi-OS Werkplekontwerp (macOS & Linux in Windows-omgeving)
1. Ondersteunde standaarden (beperk wildgroei):
   - macOS: Alleen N en N-1 versies; aankoop verplicht via leverancier gekoppeld aan Apple Business Manager
   - Linux: Alleen Ubuntu 24.04 LTS (of RHEL) via goedgekeurde standaard-image
2. Baseline beveiliging (verplicht voor Conditional Access):
   - Schijfversleuteling: FileVault 2 (macOS) / LUKS2 (Linux) met centraal opgeslagen herstelsleutel
   - EDR-agent: Zelfde platform als Windows (bijv. Defender for Endpoint op macOS & Linux)
   - OS-updates: Declarative Device Management (macOS) / unattended-upgrades (Linux), max 14 dagen achterstand
   - Firewall: Lokale firewall actief; geen inkomende poorten (zoals SSH) zonder noodzaak
3. Toegang tot bedrijfsmiddelen:
   - SaaS en Microsoft 365: Alleen via Conditional Access met status "Compliant device"
   - Legacy Windows-apps: Aanbieden via browser of AVD/DaaS (geen lokale Bootcamp/onbeheerde VM's)
4. Servicedesk-gereedheid:
   - Leg in de kennisbank standaardprocedures vast voor FileVault/LUKS-herstel en app-installatie
```

## Voorbeeld

Een softwarebedrijf met 180 medewerkers heeft 130 Windows-laptops, 35 MacBooks (UX-design en mobile developers) en 15 Ubuntu-laptops (platform engineers). Tot voor kort kochten teams MacBooks los bij een webwinkel en ontbraken FileVault-sleutels en EDR-zichtbaarheid.

```text output
Doelarchitectuur Multi-OS Softwarebedrijf:
- macOS (35 stuks):
  Inkoop gekoppeld aan Apple Business Manager -> automatische inschrijving in Intune.
  Platform SSO geactiveerd voor Entra ID-wachtwoord en wachtwoordsleutel.
  FileVault 2 verplicht; herstelsleutel opgeslagen in Intune; Defender for Endpoint actief.
- Linux (15 stuks):
  Standaard Ubuntu 24.04 LTS met LUKS2-versleuteling bij installatie (preseed/Ansible).
  Microsoft Intune-app + Edge + Defender for Endpoint voor compliance-check naar Entra ID.
  Sudo-acties worden gelogd naar centrale SIEM.
- Resultaat:
  Conditional Access blokkeert toegang tot Git, Azure en M365 vanaf onbeheerde privé-Macs en -Linux-laptops.
  100% van alle 180 endpoints rapporteert in hetzelfde compliance- en EDR-dashboard.
```

## Veelvoorkomende fouten

- **MacBooks los aanschaffen buiten Apple Business Manager (ABM)**: apparaten zijn dan niet supervised, waardoor een medewerker het MDM-profiel handmatig kan verwijderen en zero-touch heruitgifte onmogelijk is.
- **Elke Linux-distributie toestaan**: zonder standaardisatie op één LTS-distributie werken compliance-agents, VPN-clients en EDR-kernelmodules niet betrouwbaar en raakt beheer onmogelijk.
- **Ontwikkelaars standaard volledig beheerdersrecht geven zonder alternatief**: dit vergroot de schade bij malware aanzienlijk, terwijl tijdelijke privilege-verhoging (met logging) wel veilig werkt.
- **Servicedesk niet opleiden op macOS en Linux**: als eerste- en tweedelijns beheerders alleen Windows kennen, lossen gebruikers problemen zelf op met schaduw-IT.

## Controle achteraf

- Controleer of een nieuw geleverde MacBook automatisch via Apple Business Manager in de MDM verschijnt en zonder tussenkomst van IT wordt ingericht.
- Verifieer voor zowel een macOS- als een Linux-testapparaat dat de schijfversleutelingssleutel daadwerkelijk uitleesbaar is in de beheeromgeving.
- Test of een niet-compliant macOS- of Linux-apparaat (bijvoorbeeld met uitgeschakelde firewall of verouderd OS) door Conditional Access wordt geblokkeerd bij toegang tot bedrijfsdata.
- Controleer of alerts vanuit de EDR-agent op macOS en Linux in hetzelfde SOC/SIEM-kanaal binnenkomen als Windows-alerts.
---
id: ontwerp-applicatie-packaging-standaard-uitrol
title: Standaard applicatiedistributie en self-service appcatalogus (Company Portal) ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpmodel voor gestandaardiseerde applicatiepackaging, geautomatiseerde updates en een self-service appcatalogus via Company Portal met minimale beheerlast.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Endpointbeheer, Beheerprocessen]
tags: [packaging, company-portal, intune, winget, win32, appcatalogus, self-service, patching]
wp: [P2-K2-W1, B1-K2-W1]
related: [ontwerp-modern-workplace-co-management-overgang, ontwerp-endpoint-patch-ring-compliance-doelen, ontwerp-zero-touch-deployment-windows-linux-fleet, ontwerp-mac-linux-endpoints-enterprise-beheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige software-installaties kosten veel servicedesktijd, leiden tot verschillende versies op werkplekken en verleiden gebruikers tot het zelf downloaden van onveilige installatiebestanden. Door applicatiedistributie te standaardiseren met een duidelijke scheiding tussen verplichte basisapplicaties en een self-service catalogus (zoals Intune Company Portal), kunnen medewerkers zonder beheerdersrechten veilig software installeren en blijven applicaties automatisch up-to-date.

## Ontwerpprincipes en afwegingen

Een schaalbaar distributieontwerp beperkt het aantal verplichte applicaties tijdens de eerste inrichting (Autopilot/ESP) tot het absolute minimum (de "dunne basislaag"), zodat een nieuwe laptop binnen 20 tot 30 minuten gebruiksklaar is. Overige software bied je aan op basis van rolgroepen (Required) of via self-service (Available) in de Company Portal.

| Distributiemethode | Kenmerken | Voordelen | Geschikt voor |
| --- | --- | --- | --- |
| Microsoft Store (Winget) / App Store | Gekoppeld aan publieke/zakelijke store | Automatische updates, geen eigen packaging nodig | Standaard tools (Zoom, PowerToys, Notepad++, browsers) |
| Geautomatiseerde 3rd-party patching | Diensten zoals Patch My PC / Intune EAM | Honderden apps automatisch verpakt en gepatcht | Veelgebruikte Windows/macOS software (Adobe, 7-Zip, Java) |
| Custom Win32-pakket (.intunewin) | Eigen verpakking met PSAppDeployToolkit (PSADT) | Volledige controle over parameters, detectie en logging | Maatwerk, branche-applicaties (ERP, EPD, CAD) |
| Web-app / PWA-koppeling | Snelkoppeling in browser/Startmenu | Geen lokale installatie of onderhoud nodig | SaaS-portalen, HR-systemen, financiële cloud-apps |

Maak bij het ontwerp altijd een duidelijke keuze voor het verpakkingsformaat en de detectieregels. Vermijd het door elkaar gebruiken van losse MSI-lijn-of-business (LOB) pakketten en Win32-pakketten tijdens Windows Autopilot, omdat dit installatieconflicten (Windows Installer mutex) veroorzaakt.

## Aanpak en sjabloon

Leg een vast intake-, verpakkings- en testproces vast zodat elke applicatie op dezelfde voorspelbare manier wordt uitgerold, bijgewerkt en weer verwijderd kan worden.

```text safe
Standaard Ontwerpkader Applicatiedistributie & Catalogus
1. Categorisering in de catalogus:
   - Basislaag (Required bij Autopilot): M365 Apps, Edge, VPN/ZTNA-client, EDR-agent (max 5 apps)
   - Rolgebonden (Required per afdelingsgroep): ERP-client, CAD-suite, specifieke plugins
   - Self-service (Available in Company Portal): Goedgekeurde gratis/standaard tools (bijv. VLC, VS Code)
   - Goedkeuringsplichtig (Available met licentiecheck): Betaalde software (Visio, Adobe Creative Cloud)
2. Verpakkingsstandaard (Win32):
   - Gebruik uniforme wrapper (bijv. PSAppDeployToolkit) voor silent install & uninstall
   - Verplichte velden: versienummer in naam, logo, duidelijke beschrijving, eigenaar, uninstall-commando
   - Detectieregel op exacte bestandsversie of MSI-productcode + versievergelijking (>=)
3. Update- en ringstrategie:
   - Ring 0 (IT-test, 5 devices) -> Ring 1 (Pilot, 5% van organisatie, +3 dagen) -> Ring 2 (Productie, +7 dagen)
   - Kritieke securitypatches (zero-day in browser/PDF-reader): versnelde uitrol binnen 24-48 uur
4. Lifecycle en opschoning:
   - Jaarlijkse review: apps met < 5 installaties of EOL-status uitfaseren en actief verwijderen
```

## Voorbeeld

Een middelgrote onderwijsinstelling (350 medewerkers) beheerde 95 verschillende softwarepakketten handmatig met losse scripts. Na herontwerp op basis van Intune, Winget en een self-service Company Portal wordt het applicatielandschap fors vereenvoudigd.

```text output
Herontwerp Appcatalogus Onderwijsinstelling (95 -> 48 actieve apps):
- Basislaag (Autopilot ESP): 4 apps (M365 Apps, Chrome, Defender, Company Portal) -> uitroltijd 22 min
- Store/Winget & 3rd-party patchdienst: 31 standaard apps (o.a. Adobe Reader, VLC, Audacity, Python)
  -> automatische maandelijkse updates via 3 ringen zonder handmatig verpakken
- Custom Win32 (PSADT): 13 vakspecifieke en administratieve apps (o.a. leerlingvolgsysteem, roostertool)
- Self-service catalogus: 26 apps direct installeerbaar door docenten zonder admin-rechten
- Betaalde apps (8 stuks): gekoppeld aan Entra ID-toegangspakket met goedkeuring door teamleider

Resultaat: 65% minder servicedesktickets voor software-installaties binnen 3 maanden.
```

## Veelvoorkomende fouten

- **Te veel zware applicaties in de verplichte Autopilot-basislaag stoppen**: hierdoor loopt de Enrollment Status Page (ESP) vast op time-outs en duurt het uitleveren van een nieuwe laptop uren.
- **Geen uninstall-commando of slechte detectieregels opnemen**: een applicatie kan dan later niet schoon worden verwijderd of blijft in een eindeloze herinstallatie-lus hangen.
- **Alleen initiële installatie inrichten zonder update-proces**: applicaties zoals browsers, PDF-lezers en compression-tools worden binnen enkele maanden kwetsbaar als ze niet structureel worden gepatcht.
- **Gebruikers zonder catalogus en zonder uitleg beperken**: als medewerkers hun benodigde goedgekeurde tools niet snel kunnen vinden in de Company Portal, zoeken ze omwegen via web-apps of privé-apparaten.

## Controle achteraf

- Test elk nieuw applicatiepakket op een schone testwerkplek zonder lokale beheerdersrechten op zowel installatie, detectie als volledige de-installatie.
- Controleer of de Company Portal heldere Nederlandse beschrijvingen, herkenbare iconen en logische categorieën bevat.
- Verifieer dat voor elke applicatie in de CMDB/catalogus een functioneel eigenaar en een updatemethode (Winget, 3rd-party patchtool of handmatige cyclus) is vastgelegd.
- Monitor het installatiesuccespercentage in Intune (streefwaarde > 98%) en analyseer terugkerende foutcodes wekelijks.
---
id: ontwerp-endpoint-backup-onedrive-kfm-strategie
title: Werkplekdata beschermen met OneDrive Known Folder Move (KFM) en SaaS-back-up
category: ontwerp
subcategory: Continuiteit
description: Ontwerpstrategie om lokale gebruikersdata op endpoints automatisch veilig te stellen via OneDrive Known Folder Move in combinatie met onafhankelijke SaaS-back-up.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Cloudontwerp]
tags: [onedrive, kfm, endpoint-backup, saas-backup, ransomware, continuiteit, m365, rpo]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-werkplekarchitectuur-modern-workplace, ontwerp-thuiswerkplek-ergonomie-beveiligingseisen, ontwerp-endpoint-security-lagen-edr-bitlocker-mfa, ontwerp-werkplek-levenscyclus-vervanging-afvoer-wipe]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een laptop wordt gestolen, crasht of door ransomware wordt geraakt, gaat lokaal opgeslagen werk verloren als er geen automatische beveiliging op endpointniveau is ontworpen. Met OneDrive Known Folder Move (KFM) worden standaardmappen zoals Bureaublad, Documenten en Afbeeldingen stilzwijgend gesynchroniseerd naar de cloud. Omdat synchronisatie alleen geen echte back-up is, combineert een volwassen ontwerp KFM altijd met een onafhankelijke SaaS-back-up buiten de Microsoft 365-tenant.

## Ontwerpprincipes en afwegingen

Het belangrijkste architectuurprincipe is het scheiden van synchronisatie (beschikbaarheid op meerdere apparaten en snelle laptopwissel) en back-up (bescherming tegen ransomware, kwaadwillende verwijdering en tenant-incidenten). OneDrive KFM maakt de fysieke laptop inwisselbaar ("stateless endpoint"), terwijl een externe immutable SaaS-back-up voldoet aan de 3-2-1-1-0 back-upregel.

| Beschermingslaag | Wat het beschermt | Wat het NIET beschermt | Typische RPO / retentie |
| --- | --- | --- | --- |
| Alleen lokale SSD | Niets bij diefstal of defect | Defecte hardware, verlies, ransomware | Geen herstel mogelijk |
| OneDrive KFM + versiebeheer | Laptopdefect, verlies, kleine gebruikersfout | Permanente verwijdering na prullenbak (93 dgn), tenant-compromise | Enkele minuten / 93 dgn prullenbak |
| Microsoft 365 Retention Policy | Bewust of per ongeluk wissen (compliance) | Overname van Global Admin of volledige tenant-uitval | Continu / instelbaar (bijv. 7 jaar) |
| Externe SaaS-back-up (immutable) | Ransomware, admin-fouten, langdurige retentie, tenant-uitval | Niet-gesynchroniseerde mappen buiten KFM (zoals `C:\Temp`) | 4 tot 24 uur / 1 tot 7 jaar |

Let bij het ontwerp goed op uitzonderingen: PST-bestanden, lokale databases (SQLite/Access), grote videobestanden en ontwikkelmappen (`node_modules`, `.git`) horen niet in OneDrive KFM thuis omdat ze synchronisatieconflicten en bandbreedteproblemen veroorzaken.

## Aanpak en sjabloon

Richt KFM stilzwijgend in via Intune (Settings Catalog) en communiceer duidelijk aan medewerkers welke mappen wel en niet beschermd worden (met name de map `Downloads` valt standaard buiten KFM!).

```text safe
Ontwerpsjabloon Endpoint-databescherming (KFM + SaaS-back-up)
1. OneDrive KFM-beleid (via Intune Settings Catalog):
   - Silently sign in users to the OneDrive sync app: Enabled
   - Silently move Windows known folders (Desktop, Documents, Pictures) to OneDrive: Enabled
   - Files On-Demand: Enabled (beperkt lokale SSD-belasting)
   - Uitsluiten van bestandstypen: *.pst, *.ost, *.tmp, *.vhdx, *.iso
   - Blokkeer KFM op gedeelde pc's en VDI zonder persistent profiel
2. Uitzonderingen voor specifieke profielen:
   - Developers: broncode in Git (Azure DevOps/GitHub), niet in Documenten/OneDrive
   - CAD/Media : werkbestanden in centrale PDM/SharePoint/NAS, niet op Bureaublad
3. Onafhankelijke SaaS-back-up (buiten primaire M365-tenant):
   - Scope: Exchange Online, OneDrive for Business, SharePoint Online, Teams
   - Frequentie: minimaal 2x per dag (RPO <= 12 uur)
   - Immutability (object lock) + gescheiden authenticatie (geen gedeeld Global Admin-account)
   - Retentie: 30 dagen dagelijks, 12 maanden maandelijks (of conform wettelijke bewaartermijn)
4. Gebruikerscommunicatie:
   - Meld expliciet dat C:\Downloads en lokale C:\-mappen NIET geback-upt worden
```

## Voorbeeld

Een Nederlandse zorgstichting met 400 medewerkers wil overstappen op snelle laptopvervanging (swap binnen 1 uur) zonder dataverlies en moet aantoonbaar voldoen aan hersteleisen uit de NEN 7510.

```text output
Implementatieoverzicht Zorgstichting (400 endpoints):
- Endpointlaag:
  OneDrive KFM stilzwijgend geactiveerd op 360 persoonlijke laptops (40 gedeelde zorg-pc's uitgesloten).
  Files On-Demand actief -> gemiddeld lokaal schijfgebruik daalt met 42%.
  Bestandstypen *.pst en *.iso geblokkeerd voor synchronisatie.
- SaaS-back-uplaag:
  Externe cloud-to-cloud back-up in EU-regio met immutable opslag (Object Lock 30 dagen).
  Back-upschema: elke 8 uur voor OneDrive, SharePoint en Exchange Online.
  Aparte beheertoegang met eigen MFA buiten Entra ID van de zorgstichting.
- Hersteltest (kwartaaltest):
  Laptop van testgebruiker gewist -> nieuwe laptop via Autopilot ingericht -> binnen 28 minuten
  waren Bureaublad en Documenten volledig terug. Herstel van 100 verwijderde bestanden uit SaaS-back-up: 6 minuten.
```

## Veelvoorkomende fouten

- **Denken dat OneDrive KFM een volledige back-up is**: synchronisatie repliceert ook versleutelde bestanden na een ransomware-aanval en beschermt niet tegen langdurige retentie-eisen of verlies van tenant-toegang.
- **Vergeten dat de map `Downloads` niet door KFM wordt meegenomen**: veel medewerkers bewaren belangrijke facturen en contracten maandenlang in `Downloads` en verliezen die bij een laptopwissel.
- **KFM zonder bestandsfilter uitrollen bij ontwikkelaars of video-editors**: tienduizenden kleine build-bestanden of gigabytes aan ruwe video's blokkeren de OneDrive-syncclient volledig.
- **De SaaS-back-up beheren met dezelfde Entra ID-beheerdersaccounts**: als een aanvaller de Microsoft 365-tenant overneemt, kan deze anders ook direct de back-ups verwijderen.

## Controle achteraf

- Controleer in het Microsoft 365 Apps Admin Center (OneDrive Sync Health) of minimaal 95 procent van de beheerde persoonlijke laptops zonder sync-fouten draait en KFM actief heeft.
- Verifieer met een proef-restore of een willekeurig verwijderd document én een complete gebruikersmap binnen de gestelde RTO uit de externe SaaS-back-up zijn terug te zetten.
- Controleer of de SaaS-back-up daadwerkelijk in een goedgekeurde EU-dataregio staat en over immutability beschikt.
- Bevestig dat de lokale map `Downloads` en andere niet-gesynchroniseerde locaties expliciet zijn benoemd in de gebruikershandleiding bij onboarding.
---
id: ontwerp-hardware-standaardisatie-profielen
title: Werkplekprofielen (kantoor, mobiel, CAD/developer, flexibel) en hardwarestandaarden opstellen
category: ontwerp
subcategory: Governance en advies
description: Methode om werkplekhardware te standaardiseren in vier herkenbare gebruikersprofielen met vaste specificaties, randapparatuur en levenscyclusafspraken.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Governance, Endpointbeheer]
tags: [hardwarestandaard, werkplekprofielen, standaardisatie, laptop, randapparatuur, inkoop, lifecycle, ergonomie]
wp: [P2-K1-W1, P2-K1-W2]
related: [device-vervangingscyclus-planning, ontwerp-werkplek-levenscyclus-vervanging-afvoer-wipe, ontwerp-byod-cope-cyod-toestelbeleid, ontwerp-onboarding-offboarding-hardware-logistiek]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer elke afdeling of manager zelf laptops en monitoren uitkiest, ontstaat een onbeheersbare verzameling van tientallen hardwaremodellen, opladers, dockingstations en drivers. Door de organisatie in te delen in maximaal drie tot vijf gestandaardiseerde werkplekprofielen verlaag je de inkoopkosten, versnel je de uitrol en vervanging bij defecten, en verbeter je de voorspelbaarheid van het jaarlijkse IT-budget.

## Ontwerpprincipes en afwegingen

Standaardisatie draait om het afdekken van 90 tot 95 procent van alle functies met een klein aantal vooraf geteste configuraties. Uitzonderingen blijven mogelijk, maar alleen via een formeel uitzonderingsproces met inhoudelijke onderbouwing en budgetgoedkeuring. Kies daarnaast voor zakelijke hardwarelijnen (enterprise-serie) vanwege consistente driverpakketten, 3 tot 4 jaar on-site garantie (NBD) en langere modelbeschikbaarheid.

| Werkplekprofiel | Doelgroep | Minimale hardwarestandaard (richtlijn) | Randapparatuur & connectiviteit |
| --- | --- | --- | --- |
| Standaard kantoor | Administratie, HR, beleid, ondersteuning | 14" of 15" zakelijke laptop, 16 GB RAM, 512 GB SSD | USB-C monitor met geïntegreerde dock (65W+), muis, toetsenbord |
| Mobiel / Ambulant | Accountmanagers, consultants, buitendienst | 13" of 14" lichtgewicht (< 1,3 kg), 16 GB RAM, 512 GB SSD, optioneel 4G/5G | Compacte USB-C lader, privacyfilter, noise-cancelling headset |
| Power-user (CAD / Dev / Data) | Ontwikkelaars, engineers, GIS, grafisch | 15" of 16" workstation, 32-64 GB RAM, 1 TB SSD, optioneel dedicated GPU | Krachtige dock (100-130W+), 2x 27" QHD/4K monitor |
| Flexibel / Taakgericht | Balie, productie, zorgpost, oproepkrachten | Mini-pc / thin client of robuuste 14" gedeelde laptop, 16 GB RAM, 256 GB SSD | Vaste monitor, barcode/NFC-lezer, VESA-montage |

Let bij het standaardiseren op toekomstige eisen: een laptop gaat gemiddeld 4 jaar mee. Besparen op werkgeheugen (bijvoorbeeld 8 GB RAM in plaats van 16 GB) of kiezen voor niet-uitbreidbare configuraties leidt in jaar 3 en 4 tot prestatieklachten en vroegtijdige vervanging.

## Aanpak en sjabloon

Inventariseer eerst de huidige functiegroepen en applicatie-eisen (RAM, CPU, GPU, schermgrootte en mobiliteit), en vertaal dit naar een compacte hardwarecatalogus die jaarlijks wordt geactualiseerd met de leverancier.

```text safe
Sjabloon Hardwarestandaard & Werkplekprofielen
1. Profieldefinitie (per profiel vastleggen):
   - Profielnaam en doelgroep (bijv. Profiel A - Standaard Kantoor)
   - Referentiemodel (1 primair model + 1 gelijkwaardig alternatief bij leveringsproblemen)
   - Minimale specs: CPU-klasse, RAM (min. 16 GB), SSD (NVMe, TPM 2.0), scherm (mat/IPS, min. 300 nits)
   - Garantie & support: 4 jaar Next Business Day (NBD) on-site + Keep Your Hard Drive (KYHD)
2. Randapparatuur-standaard (kantoor & thuis):
   - Standaard aansluiting: 100% USB-C / Thunderbolt met Power Delivery (één kabel voor beeld, netwerk, stroom)
   - Monitor: 27" QHD met ingebouwde USB-C hub en RJ45-poort (vervangt losse dockingstations op kantoor)
   - Ergonomie: in hoogte verstelbare monitor/laptopstandaard, los toetsenbord en muis
3. Governance en uitzonderingen:
   - Afwijking van standaard alleen bij aantoonbare applicatie-eis of medische (Arbo) indicatie
   - Jaarlijkse herijking in Q4 op basis van nieuwe leveranciersmodellen en garantie-ervaringen
4. Levenscyclus:
   - Standaard afschrijving: 4 jaar (Power-user/Mobiel optioneel 3 jaar bij intensief gebruik)
```

## Voorbeeld

Een technisch ingenieursbureau met 140 medewerkers had 23 verschillende laptoptypen in omloop, wat leidde tot problemen met docks op flexplekken en hoge beheerlast. De IT-adviseur reduceert dit naar drie standaardprofielen en één uniforme werkplekaansluiting.

```text output
Nieuwe Hardwarecatalogus Ingenieursbureau (140 medewerkers):
- Profiel 1 - Kantoor (45 pers.): 14" zakelijke laptop, 16 GB RAM, 512 GB SSD (EUR 1.150 incl. 4 jr NBD)
- Profiel 2 - Mobiel (25 pers.) : 13,3" ultrabook 1,1 kg, 16 GB RAM, 512 GB SSD, 5G + privacyfilter (EUR 1.450)
- Profiel 3 - CAD/BIM (70 pers.): 16" mobile workstation, 64 GB RAM, 1 TB NVMe, RTX-GPU (EUR 2.850)

Flexplek-standaard op kantoor:
- Alle 110 werkplekken uitgerust met 2x 27" USB-C monitoren (100W PD + Ethernet).
- Alleen CAD-plekken (50 stuks) voorzien van 180W Thunderbolt-dock voor zware workstations.
Resultaat: 18% lagere inkoopprijs door volumekorting en directe inwisselbaarheid op alle flexplekken.
```

## Veelvoorkomende fouten

- **Consumentenlaptops inkopen op basis van een lagere aanschafprijs**: consumentenmodellen missen vaak zakelijke BIOS-beheeropties, hebben kortere garantie, wisselen elke paar maanden van interne componenten en veroorzaken driverproblemen.
- **Geen rekening houden met Power Delivery-vermogen van dockingstations**: een standaard 65W USB-C monitor laadt een zware 130W CAD-workstation niet op, waardoor de accu tijdens het werk leegloopt.
- **Te veel profielen definiëren (bijvoorbeeld 8 of 10 smaken)**: hierdoor verdwijnen de schaalvoordelen van voorraadbeheer, inkoopkorting en snelle swap-vervanging.
- **Vergeten om een uitzonderingsproces vast te leggen**: zonder formeel pad voor Arbo-aanpassingen (zoals extra groot scherm of ergonomische muis) of specifieke developer-eisen ontstaat alsnog schaduwinkoop.

## Controle achteraf

- Controleer of minimaal 90 procent van de medewerkers probleemloos in één van de vastgestelde standaardprofielen past.
- Test elk nieuw referentiemodel fysiek op een standaard kantoorflexplek (beeld, opladen, bekabeld netwerk, audio en slaapstand/ontwaken) voordat grootschalige inkoop plaatsvindt.
- Verifieer of Autopilot-registratie (hardware hash) of Apple Business Manager-koppeling en NBD-garantie contractueel zijn vastgelegd bij de leverancier.
- Bevestig dat de levensduur en het jaarlijkse vervangingsbudget per profiel zijn afgestemd met Financiën en Inkoop.
---
id: ontwerp-accessibility-digitale-toegankelijkheid-wcag
title: Digitale toegankelijkheid (WCAG 2.1/2.2 en EAA) meenemen in IT- en applicatieontwerp
category: ontwerp
subcategory: Governance en advies
description: Praktisch ontwerpkader om WCAG 2.1/2.2 niveau AA en de European Accessibility Act (EAA) vanaf het begin te borgen in IT-werkplekken, portalen en applicaties.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Kwaliteit]
tags: [wcag, toegankelijkheid, eaa, accessibility, inclusie, overheid, ux-ontwerp, compliance]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-thuiswerkplek-ergonomie-beveiligingseisen, ontwerp-vergaderruimtes-teams-rooms-av-ontwerp, ontwerp-kiosk-gedeelde-werkplekken-zorg-retail, ontwerp-werkplekarchitectuur-modern-workplace]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Digitale toegankelijkheid zorgt ervoor dat websites, interne portalen, werkplekken en kiosks bruikbaar zijn voor iedereen — inclusief mensen met een visuele, auditieve, motorische of cognitieve beperking. Voor Nederlandse overheden en publieke instellingen is naleving van WCAG 2.1 niveau AA al wettelijk verplicht, en sinds juni 2025 verplicht de European Accessibility Act (EAA) dit ook voor veel commerciële diensten (zoals e-commerce, bankieren, vervoer en betaal-/aanmeldterminals). Door toegankelijkheid direct in het IT-ontwerp op te nemen voorkom je dure herbouw achteraf en sluit je medewerkers en klanten niet buiten.

## Ontwerpprincipes en afwegingen

De Web Content Accessibility Guidelines (WCAG 2.1 en 2.2) zijn opgebouwd rond vier kernprincipes (POUR): Waarneembaar (Perceivable), Bedienbaar (Operable), Begrijpelijk (Understandable) en Robuust (Robust). Niveau AA is de gangbare Europese norm (EN 301 549) voor zowel publieke als EAA-plichtige diensten.

| WCAG-principe | Kernvraag in het ontwerp | Concrete technische voorbeelden |
| --- | --- | --- |
| Waarneembaar | Kan elke gebruiker de informatie waarnemen? | Kleurcontrast min. 4,5:1 voor tekst, alt-teksten voor afbeeldingen, ondertiteling bij video en Teams-vergaderingen |
| Bedienbaar | Werkt alles zonder muis en zonder tijdsdruk? | Volledige toetsenbordnavigatie met zichtbare focus, geen keyboard-traps, ruime klikvlakken (WCAG 2.2: min. 24x24 px) |
| Begrijpelijk | Zijn navigatie, taal en foutmeldingen helder? | Consistente menustructuur, duidelijke invoerlabels, concrete foutmeldingen met herstelsuggestie |
| Robuust | Werkt het met hulpsoftware (schermlezers)? | Semantische HTML, correcte ARIA-attributen, compatibiliteit met schermlezers (NVDA, JAWS, VoiceOver) |

Toegankelijkheid beperkt zich niet tot publieke websites. Ook interne IT-systemen (servicedeskportaal, HR-systeem, intranet), werkplekhulpmiddelen (Windows Toegankelijkheid, schermvergroting, spraakherkenning) en fysieke zelfbedieningskiosks (hoogte, contrast, spraakuitvoer) vallen binnen een inclusief IT-ontwerp.

## Aanpak en sjabloon

Borg toegankelijkheid als vast niet-functioneel vereiste (NFR) in elk Programma van Eisen (PvE), aanbesteding en architectuurreview, zodat leveranciers en ontwikkelteams hier vanaf dag één op worden getoetst.

```text safe
Ontwerpchecklist Digitale Toegankelijkheid (WCAG 2.1/2.2 AA & EAA)
1. Eisen bij inkoop en selectie (SaaS / maatwerk / hardware):
   - Eis aantoonbare naleving van EN 301 549 / WCAG 2.1/2.2 niveau AA
   - Vraag een actueel VPAT / ACR (Accessibility Conformance Report) of recent onderzoeksrapport op
   - Neem herstelplicht voor toegankelijkheidsgebreken op in het contract en de SLA
2. Werkplek- en UC-ontwerp:
   - Sta OS-toegankelijkheidsfuncties toe in MDM-beleid (niet blokkeren via GPO/Intune):
     Verteller/schermlezer, vergrootglas, hoog contrast, kleurfilters, live ondertiteling
   - Activeer live ondertiteling en transcriptie in Microsoft Teams / vergaderruimtes
   - Kiosks: schermhoogte bereikbaar voor rolstoelgebruikers, hoog contrast, audio-ondersteuning
3. Teststrategie bij oplevering:
   - Geautomatiseerde scan (bijv. axe / Lighthouse) -> vangt ~30-40% van de fouten
   - Handmatige toetsenbordtest (Tab, Shift+Tab, Enter, Escape, pijltjestoetsen)
   - Schermlezertest (NVDA / VoiceOver) en zoomtest op 200% zonder horizontaal scrollen
4. Governance:
   - Wijs een eigenaar aan en publiceer/actualiseer de toegankelijkheidsverklaring waar verplicht
```

## Voorbeeld

Een Nederlandse onderwijsinstelling besteedt een nieuw studentenportaal en een digitaal aanmeldsysteem aan, en vernieuwt tegelijkertijd de aanmeldzuilen in de centrale hal. De IT-architect neemt toegankelijkheid op als knock-outcriterium in het ontwerp.

```text output
Toegankelijkheidsborging Onderwijsinstelling:
- Inkoop studentenportaal:
  Leverancier A valt af omdat het formulier niet volledig met toetsenbord te bedienen is.
  Leverancier B levert onafhankelijk WCAG 2.1 AA-auditrapport + contractuele hersteltermijn (30 dgn).
- Werkplekbeleid (Intune):
  Controle op Settings Catalog toont dat kleurfilters en live ondertiteling waren geblokkeerd;
  beleid aangepast zodat medewerkers deze direct zelf kunnen inschakelen.
- Aanmeldzuilen (kiosks):
  Schermen geplaatst op 95-120 cm hoogte (rolstoeltoegankelijk), lettergrootte vergrootbaar,
  contrastverhouding > 7:1 en koptelefoonaansluiting met spraakbegeleiding.
```

## Veelvoorkomende fouten

- **Alleen vertrouwen op een geautomatiseerde toegankelijkheidsscan**: tools detecteren missende alt-teksten en contrastfouten, maar zien niet of een alt-tekst zinvol is of of een formulier logisch met het toetsenbord werkt.
- **Een toegankelijkheids-overlay (widget) installeren als snelle oplossing**: losse JavaScript-widgets lossen onderliggende semantische HTML- en schermlezerproblemen niet op en voldoen niet aan WCAG of de EAA.
- **Toegankelijkheidsfuncties van Windows/macOS dichtzetten via MDM-beveiligingsbeleid**: te strenge lockdown-profielen schakelen soms onbedoeld schermlezers, spraak-naar-tekst of vergrootglas uit.
- **Toegankelijkheid pas testen na livegang**: fouten in het ontwerp van componenten, kleurpaletten of PDF-generatie zijn achteraf vaak vijf tot tien keer duurder om te herstellen.

## Controle achteraf

- Voer op elk nieuw portaal of interne webapplicatie een volledige toetsenbordtest en 200%-zoomtest uit voordat de acceptatietest wordt goedgekeurd.
- Controleer of bij externe SaaS-leveranciers een actueel VPAT/ACR of onafhankelijk WCAG-rapport is gedocumenteerd in het architectuurdossier.
- Verifieer op een standaard beheerde werkplek dat ingebouwde toegankelijkheidshulpmiddelen (schermlezer, hoog contrast, live ondertiteling) zonder beheerdersrechten te activeren zijn.
- Controleer of toegankelijkheid onderdeel uitmaakt van de Definition of Done bij wijzigingen en nieuwe releases.
---
id: ontwerp-onboarding-offboarding-hardware-logistiek
title: Hardware-logistiek en voorraadbeheer voor onboarding, uitval (swap) en offboarding ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Operationeel procesontwerp voor buffervoorraad, snelle hardware-swap, zero-touch uitlevering en veilige inname bij in-, door- en uitstroom van medewerkers.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheerprocessen, Endpointbeheer]
tags: [onboarding, offboarding, hardware-logistiek, voorraadbeheer, swap, cmdb, assetmanagement, lifecycle]
wp: [P2-K2-W1, B1-K2-W2]
related: [ontwerp-werkplek-levenscyclus-vervanging-afvoer-wipe, device-vervangingscyclus-planning, ontwerp-zero-touch-deployment-windows-linux-fleet, ontwerp-hardware-standaardisatie-profielen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe medewerker die op dag één zonder laptop zit of een zieke collega die bij een kapotte laptop dagenlang niet kan werken, kost direct productiviteit en vertrouwen in IT. Tegelijkertijd vormen niet-ingeleverde laptops van vertrokken medewerkers een serieus informatiebeveiligings- en kostenrisico. Met een strak ontworpen proces voor hardware-logistiek, buffervoorraad en CMDB-registratie verlopen onboarding, vervanging (swap) en offboarding voorspelbaar, snel en aantoonbaar veilig.

## Ontwerpprincipes en afwegingen

Goede hardware-logistiek verbindt HR-processen (in- en uitdiensttreding), ITSM/CMDB (registratie op serienummer en gebruiker), MDM (zero-touch inrichting en remote wipe) en fysieke distributie (kantoorvoorraad of leverancier-fulfilment). Kies bewust of je voorraad en verzending zelf op kantoor doet of uitbesteedt aan een fulfilmentpartner (Device-as-a-Service / voorraad bij reseller).

| Logistiek proces | Doelstelling (SLA-richtlijn) | Benodigde voorraad / inrichting | Cruciale koppeling |
| --- | --- | --- | --- |
| Onboarding (nieuwe medewerker) | Werkplek werkend op dag 1, aanvraag >= 10 werkdagen vooraf | Voorraad per standaardprofiel of direct drop-ship via Autopilot/ABM | HR-systeem -> ITSM-ticket -> Entra ID + CMDB |
| Uitval / Swap (defect of diefstal) | Vervangend toestel binnen 4 uur (kantoor) of 24 uur (thuis) | Vaste swap-buffer van 3 tot 5% per standaardprofiel | OneDrive KFM + Autopilot voor snelle dataherstel |
| Offboarding (uitdiensttreding) | Toestel uiterlijk laatste werkdag retour en direct geblokkeerd | Retourdoos/koerier voor thuiswerkers + fysieke innamecheck | HR einddatum -> account uit + BitLocker/wipe + CMDB |
| Heruitgifte / Afvoer (ITAD) | Schoonmaken, herkeuren of gecertificeerd wissen binnen 10 dagen | Technische inspectie (accu/schade) + gecertificeerde wipe | CMDB-status naar `In voorraad` of `Afgevoerd` |

De grootte van de buffervoorraad (swap- en instroompool) bereken je op basis van het gemiddelde uitvalpercentage (vaak 3 tot 5 procent per jaar), verwachte personeelsgroei en de levertijd van de leverancier. Standaardisatie op een klein aantal hardwareprofielen verkleint de benodigde buffer drastisch.

## Aanpak en sjabloon

Richt een gesloten keten in waarin geen enkel apparaat de deur uitgaat of binnenkomt zonder statuswijziging in de CMDB en een automatische trigger vanuit HR.

```text safe
Procesontwerp Hardware-logistiek & Voorraadbeheer
1. Voorraad- en buffernorm:
   - Swap-buffer per standaardprofiel: 4% van actieve vloot (minimum 2 stuks per profiel)
   - Bestelpunt (reorder level): bestel bij zodra beschikbare voorraad onder 50% van buffer zakt
   - Opslag: afsluitbare IT-ruimte met toegangscontrole; serienummers gekoppeld aan Autopilot/ABM
2. Onboarding-workflow (T-10 werkdagen tot dag 1):
   - T-10: HR registreert nieuwe medewerker + werkplekprofiel -> automatisch ITSM-ticket
   - T-5 : IT reserveert serienummer in CMDB, controleert Autopilot/ABM-profiel en accessoires
   - T-2 : Aangetekende verzending naar huisadres of klaarleggen op kantoorlocatie
   - T-0 : Medewerker logt in met TAP (Temporary Access Pass) en start zero-touch inrichting
3. Swap-workflow bij uitval:
   - Servicedesk registreert defect -> geeft direct swap-toestel uit buffer uit
   - Defect toestel gaat via NBD-garantie naar reparatie en na reset terug in de swap-pool
4. Offboarding-workflow (T-5 tot T+5 werkdagen):
   - T-5 : Automatische herinnering aan manager + retourinstructie (of retourdoos per koerier)
   - T-0 : 17:00 uur account blokkeren, sessies intrekken; bij verlies direct remote lock/wipe
   - T+1 : Fysieke inname: controleer serienummer, lader, schade en verwijder Activation Lock
   - T+3 : Wis toestel (Autopilot Reset / Wipe), inspecteer accustatus (>80% = heruitgifte, <80% = afvoer/vervanging)
```

## Voorbeeld

Een landelijke zakelijke dienstverlener met 500 medewerkers werkt hybride (veel thuiswerkers) en neemt maandelijks gemiddeld 8 nieuwe collega's aan. Voorheen raakten gemiddeld 12 laptops per jaar "zoek" bij uitdiensttreding en duurde een vervanging bij defect vier werkdagen.

```text output
Herontwerp Logistiek Dienstverlener (500 werkplekken):
- Buffervoorraad (2 standaardprofielen):
  Profiel Kantoor (420 stuks): buffer = 16 laptops (4%) + 4 uitbreidingsvoorraad
  Profiel Power   (80 stuks) : buffer =  4 laptops (5%)
- Fulfilment voor thuiswerkers:
  IT-partner beheert de fysieke voorraad (Autopilot-geregistreerd) en verstuurt op afroep vanuit ITSM:
  Onboarding: levering op huisadres op T-2 werkdagen.
  Swap      : melding voor 15:00 uur -> volgende werkdag voor 12:00 uur nieuwe laptop aan huis + retourlabel.
- Offboarding borging:
  Manager krijgt verplicht akkoordpunt in HR-uitdienstproces voor hardware-inlevering.
  Niet binnen 5 werkdagen retour -> automatische escalatie naar HR + remote lock via Intune.
Resultaat: Swap-tijd daalt van 4 werkdagen naar < 24 uur; 99% van de uitdienst-laptops aantoonbaar retour.
```

## Veelvoorkomende fouten

- **Geen koppeling tussen HR-systeem en IT-servicedesk**: IT hoort pas op de eerste werkdag dat iemand start, of weken na vertrek dat iemand uit dienst is, waardoor voorraadplanning en beveiliging falen.
- **Hardware uitlenen of ruilen zonder CMDB-update**: binnen een jaar klopt de administratie niet meer, waardoor onbekend is welke medewerker welk serienummer in bezit heeft bij een beveiligingsincident of audit.
- **Heruitgifte zonder fysieke en accukwaliteitscontrole**: een nieuwe medewerker ontvangt een gebruikte laptop met een versleten accu (50% capaciteit) of ontbrekende oplader, wat direct een slechte eerste indruk geeft.
- **Vergeten Activation Lock (Apple) of BitLocker/MDM-registratie netjes vrij te geven bij afvoer**: ingeleverde MacBooks of laptops zijn dan onbruikbaar voor heruitgifte of hebben geen restwaarde bij de ITAD-partner.

## Controle achteraf

- Controleer elk kwartaal via een steekproef of de fysieke buffervoorraad in de opslagruimte exact overeenkomt met de aantallen en serienummers in de CMDB.
- Meet de gemiddelde doorlooptijd van onboarding (tijdige levering op dag 1) en hardware-swap (tijd tot weer productief) en stuur de buffernorm bij als de SLA niet wordt gehaald.
- Verifieer maandelijks de lijst met uitdiensttredingen uit HR tegen ingeleverde en gewiste apparaten in Intune/MDM en de CMDB.
- Test periodiek het bestelpunt (reorder alert) en de retourprocedure voor thuiswerkers met een volledige proefzending.
