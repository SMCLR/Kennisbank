---
id: ontwerp-nis2-zorgplicht-technische-maatregelen
title: NIS2-richtlijn en Cyberbeveiligingswet vertalen naar technische maatregelen in IT-ontwerp
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om de tien wettelijke zorgplichtmaatregelen uit de NIS2-richtlijn en Nederlandse Cyberbeveiligingswet te vertalen naar aantoonbare technische IT-maatregelen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Compliance, Security]
tags: [nis2, cyberbeveiligingswet, zorgplicht, meldplicht, compliance, risicobeheer, governance, securityarchitectuur]
wp: [P2-K1-W1, P2-K2-W1]
related: [iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, ontwerp-audit-readiness-bewijsstukken-dossier, ontwerp-supply-chain-security-sbom-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Europese NIS2-richtlijn, in Nederland omgezet in de Cyberbeveiligingswet (Cbw), verplicht essentiële en belangrijke entiteiten tot aantoonbare risicobeheersing (zorgplicht) en snelle incidentmelding (meldplicht binnen 24 uur voor vroegtijdige waarschuwing). Dit artikel helpt IT-architecten en technisch adviseurs om de juridische eisen direct te vertalen naar concrete, toetsbare infrastructuur- en beheermaatregelen in een IT-ontwerp.

## Ontwerpprincipes en afwegingen

De zorgplicht vereist een all-hazards-benadering: niet alleen cyberaanvallen, maar ook fysieke uitval, leveranciersstoringen en menselijke fouten vallen binnen de scope. Maatregelen moeten proportioneel zijn aan het risicoprofiel, de omvang van de organisatie en de maatschappelijke impact bij uitval. In een architectuurontwerp leg je per zorgplichtdomein zowel de technische implementatie als het bijbehorende bewijsstuk vast.

| NIS2-zorgplichtdomein | Technische vertaling in IT-ontwerp | Primair bewijsstuk voor toezicht |
| --- | --- | --- |
| Risicoanalyse en beveiligingsbeleid | CMDB met kroonjuwelen, risicoregister, jaarlijkse architectuurreview | Goedgekeurd risicodossier en architectuurplaat |
| Incidentafhandeling en meldplicht | Centrale SIEM-logging, EDR op endpoints, runbooks met 24u/72u-tijdlijn | Incidentresponsdraaiboek en testverslag oefening |
| Bedrijfscontinuiteit en crisisbeheer | 3-2-1-1-0 back-up met immutability, gescheiden DR-locatie, geteste RTO/RPO | Hersteltestrapporten en BCP-documentatie |
| Beveiliging toeleveringsketen | Leveranciersclassificatie, MFA/VPN-beperking voor derden, SBOM-eis | Leveranciersregister en getekende beveiligingsbijlagen |
| Kwetsbaarheden en cryptografie | Patch-SLA's op basis van risico, TLS 1.3, versleutelde schijven, PKI | Kwetsbaarheidsrapporten en cryptografiebeleid |
| Toegangsbeheer en MFA | RBAC, phishing-resistente MFA (FIDO2), PAM/bastion voor beheerders | Toegangsreview en Conditional Access-beleid |

## Aanpak en sjabloon

Start het ontwerp met het vaststellen of de organisatie onder de categorie essentieel of belangrijk valt en baken de netwerk- en informatiesystemen af die de primaire dienstverlening ondersteunen. Koppel vervolgens elk systeem aan concrete technische maatregelen en wijs per maatregel een aantoonbare eigenaar en controlefrequentie toe.

```text safe
NIS2 Zorgplicht Traceability Matrix (ontwerpsjabloon)
1. Entiteit & Scope:
   - Categorie       : [Essentieel / Belangrijk / Ketenpartner]
   - Primaire dienst : [Omschrijving kritieke dienstverlening]
   - Systemen (scope): [ERP, EPD/ZIS, Identity Provider, Netwerkcore, Back-up]

2. Mapping per maatregel:
   - Zorgplicht-ID   : NIS2-Art21-2c (Bedrijfscontinuiteit)
   - Technisch ontwerp: Immutable off-site back-up, air-gapped herstelkopie
   - Doelwaarde      : RPO <= 4 uur, RTO <= 24 uur
   - Eigenaar        : Infrastructuurteam
   - Verificatie     : Kwartaal-restoretest op geisoleerd netwerk

3. Meldplicht-keten (technisch ondersteund):
   - T+0u  : Detectie via SIEM/SOC en classificatie significant incident
   - T+24u : Vroegtijdige waarschuwing naar CSIRT en toezichthouder
   - T+72u : Formele incidentmelding met eerste impactanalyse en IOC's
   - T+1m  : Eindverslag met root cause en structurele maatregelen
```

## Voorbeeld

Een regionale Nederlandse zorginstelling (650 medewerkers, geclassificeerd als essentiële entiteit) vernieuwt haar hybride IT-omgeving rond het Elektronisch Patiëntendossier (EPD). De architect vertaalt de Cbw-zorgplicht naar een concreet maatregelenpakket voor de aanbesteding en het Technisch Ontwerp.

```text output
NIS2-ontwerpsamenvatting - Zorggroep Rivierland (650 fte)
Scope kritieke keten : EPD-cluster, Entra ID, M365, Zorgnetwerk (VLAN 10-40)

Technische ontwerpkeuzes:
- Toegang & MFA      : FIDO2-hardwaretokens verplicht voor alle IT-beheerders
                       en klinisch applicatiebeheer; Conditional Access blokkeert
                       aanmeldingen buiten NL/BE/DE zonder compliant device.
- Logging & Detectie : 24/7 MDR-aansluiting op SIEM; retentie 365 dagen;
                       automatische ticket-escalatie binnen 15 min bij P1-alert.
- Continuiteit       : 3-2-1-1-0 back-up met Object Lock (30 dagen immutable);
                       kwartaaltest EPD-restore naar geisoleerde testomgeving.
- Ketenbeveiliging   : Leveranciers alleen toegang via Just-in-Time bastion
                       met sessie-opname; geen permanente VPN-tunnels.
- Resultaat audit    : 100% dekking op alle 10 zorgplichtdomeinen met direct
                       exporteerbare bewijsstukken per kwartaal.
```

## Veelvoorkomende fouten

- **NIS2 als puur juridisch papierwerk behandelen**: beleidsdocumenten zonder technische afdwinging (zoals MFA, segmentatie en immutable back-ups) falen zowel bij een aanval als bij een inspectie.
- **Alleen de kantoor-IT in scope nemen**: OT-systemen, gebouwbeheer, medische apparatuur of koppelingen met ketenpartners blijven vaak buiten beeld terwijl die de primaire dienst kunnen stilleggen.
- **De 24-uurs meldplicht niet technisch faciliteren**: zonder centrale logging en heldere escalatieroutes ontdekt een organisatie een incident te laat om tijdig te melden.
- **Bestuurlijke verantwoordelijkheid vergeten**: onder NIS2 is het bestuur persoonlijk aansprakelijk voor goedkeuring en toezicht; het ontwerp moet daarom in begrijpelijke risicotaal worden gerapporteerd.

## Controle achteraf

- Controleer of alle tien zorgplichtonderdelen uit artikel 21 van NIS2 aantoonbaar zijn gekoppeld aan concrete technische componenten in het ontwerp.
- Verifieer of de logging- en monitoringketen voldoende detail levert om binnen 24 uur een eerste inschatting te maken van impact en grensoverschrijdende gevolgen.
- Toets of voor elke kritieke leverancier technische toegangsbeperkingen en meldafspraken contractueel en technisch zijn ingericht.
- Leg de jaarlijkse toetsing en hersteltesten vast op de compliance-kalender met een benoemde eigenaar op bestuursniveau.
---
id: ontwerp-microsegmentatie-host-firewall-ontwerp
title: Microsegmentatie ontwerpen binnen server-VLAN's tegen laterale beweging
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpmethode om oost-westverkeer binnen server-VLAN's te beperken met host-based firewalls of SDN-microsegmentatie en zo laterale beweging na een inbraak te blokkeren.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, Security]
tags: [microsegmentatie, host-firewall, laterale-beweging, zero-trust, oost-westverkeer, sdn, server-vlan, firewallbeleid]
wp: [P2-K1-W1, P2-K2-W1]
related: [zero-trust-architectuur-ontwerp-principes, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, threat-model-dataflow-vertrouwensgrenzen, ontwerp-privileged-access-paw-bastion]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele VLAN-segmentatie beschermt vooral het noord-zuidverkeer tussen netwerkzones, maar laat servers binnen hetzelfde VLAN vrij met elkaar communiceren. Als een aanvaller een enkele webserver of beheerstation overneemt, kan deze via SMB, RDP, WinRM of SSH direct doorbewegen naar andere servers. Microsegmentatie beperkt dit oost-westverkeer tot strikt noodzakelijke applicatiestromen.

## Ontwerpprincipes en afwegingen

Bij microsegmentatie verplaats je de beleidshandhaving van de netwerkrand naar de individuele workload (VM, container of fysieke server). Het uitgangspunt is default-deny voor inkomend verkeer en waar mogelijk ook voor uitgaand beheerverkeer. De keuze voor het mechanisme hangt af van de virtualisatiegraad, heterogeniteit van besturingssystemen en beschikbare beheercapaciteit.

| Aanpak | Handhavingspunt | Voordelen | Aandachtspunten |
| --- | --- | --- | --- |
| OS Host-firewall (GPO/Ansible/nftables) | Besturingssysteem van server | Geen extra licentiekosten, werkt op fysiek en cloud | Afhankelijk van OS-integriteit; beheer schaalt minder makkelijk bij 500+ servers |
| Hypervisor/SDN-firewall (bijv. NSX, vSwitch) | Virtuele NIC buiten het gast-OS | Gescheiden van het OS, centraal beleid op basis van tags | Hogere licentiekosten, werkt niet direct op bare-metal of legacy |
| Agent-based microsegmentatie | Kernel-agent met centrale controller | Platformonafhankelijk (hybride/cloud), sterke flow-visualisatie | Extra agent op elke host, vereist stabiele agent-lifecycle |
| Cloud Security Groups / NSG + ASG | Cloud-netwerklaag (Azure/AWS) | Native geintegreerd, IaC-beheerbaar | Alleen effectief binnen de betreffende cloudomgeving |

## Aanpak en sjabloon

Voer microsegmentatie altijd gefaseerd in om productie-uitval te voorkomen. Begin met volledige zichtbaarheid van bestaande netwerkstromen (discovery), groepeer servers op basis van applicatierol (tiering) en schakel pas na een succesvolle monitoringsfase over naar handhaving (enforcement).

```text safe
Gefaseerd ontwerpplan Microsegmentatie (ontwerpsjabloon)
Fase 1 - Classificatie en Tagging:
  - Ken elke server minimaal 3 labels toe: [Omgeving] [Applicatie] [Rol]
  - Voorbeeld: ENV=PROD, APP=ERP, TIER=DB

Fase 2 - Discovery & Baseline (minimaal 14 tot 30 dagen):
  - Verzamel NetFlow/IPFIX of host-firewall-logs (Audit Mode)
  - Filter periodieke processen mee (maandafsluiting, back-up, patching)

Fase 3 - Regelmatrix (Ringfencing eerst, daarna fijnmazig):
  - Blokkeer direct onnodig peer-to-peer verkeer tussen servers in zelfde tier
    (bijv. Webserver A mag nooit via SMB/445 of RDP/3389 naar Webserver B)
  - Sta infrastructuurstromen expliciet toe: DNS (53), NTP (123), AD/Kerberos,
    SIEM-collector, Patchserver, Back-up proxy
  - Sta beheerverkeer (RDP/SSH/WinRM) uitsluitend toe vanaf Management/PAW-subnet

Fase 4 - Handhaving & Beheer:
  - Zet eerst niet-productie (OTAP: O -> T -> A) op Enforce
  - Monitor geblokkeerde pakketten (Drop-logs) 7 dagen voor overgang naar P
  - Veranker regelwijzigingen in Change Management / Infrastructure as Code
```

## Voorbeeld

Een Nederlandse gemeente met 120 Windows- en Linux-servers in drie platte server-VLAN's wil ransomware-verspreiding indammen zonder direct een kostbaar SDN-platform aan te schaffen. De architect ontwerpt microsegmentatie op basis van Windows Defender Firewall via GPO en `nftables` via Ansible, gegroepeerd per applicatietier.

```text output
Microsegmentatie-ontwerp - Gemeente Noordwaard (120 servers)
Mechanisme : OS Host-firewall (GPO voor Windows, Ansible/nftables voor Linux)

Beleidsregels voor Applicatie Zaaksysteem (PROD):
- Web-tier (2x Linux)  : IN  TCP 443 vanaf Reverse Proxy (10.20.1.10/32)
                         IN  TCP 22  vanaf Bastion-subnet (10.99.10.0/28)
                         OUT TCP 8443 naar App-tier (10.30.20.11-12)
                         DENY alle directe communicatie tussen Web-01 en Web-02

- App-tier (2x Windows): IN  TCP 8443 vanaf Web-tier
                         IN  TCP 3389/5986 uitsluitend vanaf PAW-subnet
                         OUT TCP 1433 naar DB-tier (10.30.20.21/32)
                         DENY SMB (445) naar alle andere applicatieservers

- DB-tier (1x SQL)     : IN  TCP 1433 vanaf App-tier en Back-up Proxy
                         IN  TCP 3389 uitsluitend vanaf PAW-subnet
                         DENY alle uitgaande internetverbindingen

Meetbaar effect na uitrol:
- Aantal mogelijke laterale paden via RDP/SMB/SSH gedaald met 94%
- Productieverstoringen tijdens uitrol: 0 (dankzij 30 dagen audit-mode)
```

## Veelvoorkomende fouten

- **Te snel naar blokkeren zonder maandcyclus te meten**: back-upjobs, kwartaalrapportages of licentieservers die slechts eens per maand draaien worden gemist bij een te korte discoverytijd.
- **Regels op basis van losse IP-adressen beheren**: bij DHCP, autoscaling of serververvanging verouderen IP-regels snel; ontwerp beleid rond rollen, groepen of security tags.
- **Beheer- en infrastructuurstromen vergeten**: het per ongeluk blokkeren van Domain Controllers, monitoring-agents of de eigen configuratieserver (GPO/Ansible) leidt tot een lock-out.
- **Alleen inkomend verkeer filteren**: zonder uitgaande restricties kunnen gecompromitteerde servers nog steeds verbinding maken met externe Command-and-Control-servers.

## Controle achteraf

- Controleer met een interne poortscan vanuit een reguliere applicatieserver of RDP (3389), SMB (445), WinRM (5985/5986) en SSH (22) naar buurservers daadwerkelijk worden geblokkeerd.
- Verifieer of drop-logs van de host-firewalls centraal worden verzameld in het SIEM om poortscans en pogingen tot laterale beweging direct te detecteren.
- Toets of er een noodprocedure bestaat (bijvoorbeeld via out-of-band console of break-glass) om een foutieve firewallregel te herstellen bij een lock-out.
- Controleer of nieuwe servers via het provisioning-template automatisch het basis-firewallbeleid ontvangen voordat ze in productie gaan.
---
id: ontwerp-soc-siem-soar-samenwerking
title: SOC-, SIEM- en SOAR-architectuur ontwerpen: intern beheer versus uitbesteden (MDR)
category: ontwerp
subcategory: Securityarchitectuur
description: Besliskader en architectuurontwerp voor het inrichten van continue dreigingsdetectie en respons via een eigen SOC of uitbestede Managed Detection and Response (MDR).
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Monitoring]
tags: [soc, siem, soar, mdr, detectie, incident-response, logging, use-cases]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-logging-siem-architectuur-klein-middelgroot, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, ontwerp-nis2-zorgplicht-technische-maatregelen, ontwerp-vulnerability-management-proces-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Security Operations Center (SOC) combineert mensen, processen en technologie (SIEM en SOAR) om aanvallen tijdig te detecteren en in te dammen. Veel organisaties kopen een SIEM-platform aan zonder voldoende capaciteit om meldingen 24/7 op te volgen. Dit artikel biedt een helder ontwerpmodel om de samenwerking tussen SIEM, SOAR en interne of uitbestede SOC/MDR-analisten effectief in te richten.

## Ontwerpprincipes en afwegingen

Een SIEM verzamelt, normaliseert en correleert loggegevens om verdachte patronen (use cases) te herkennen. SOAR automatiseert herhalende verrijking en eerste indamming (playbooks), zoals het blokkeren van een account of isoleren van een endpoint. De belangrijkste ontwerpkeuze is het operationele model: volledig intern, hybride (co-managed) of volledig uitbesteed aan een MDR-dienstverlener. Voor een echt 24/7 intern SOC zijn minimaal 8 tot 12 fte nodig voor ploegendiensten, verlof en opleiding.

| Bedrijfsmodel | Geschikt voor | Sterke punten | Risico's en randvoorwaarden |
| --- | --- | --- | --- |
| Volledig intern SOC | Grote ondernemingen, rijksoverheid (>1500 fte) | Maximale contextkennis, volledige controle over data en tooling | Hoge personeelskosten, schaarste aan analisten, moeilijk 24/7 vol te houden |
| Hybride / Co-managed SOC | Middelgrote organisaties (250-1500 fte) | MDR doet 24/7 triage/Tier-1; eigen IT doet Tier-2/3 en context | Duidelijke RACI-verdeling en gedeeld ticketsysteem zijn cruciaal |
| Volledig uitbesteed (MDR) | MKB, onderwijs, kleinere zorginstellingen (<250 fte) | Snel operationeel, voorspelbare kosten, 24/7 dekking inclusief EDR | Afhankelijk van kwaliteit leverancier; eigen mandaat voor isolatie nodig |

## Aanpak en sjabloon

Ontwerp de keten vanuit relevante aanvalsscenario's (bijvoorbeeld gebaseerd op MITRE ATT&CK) in plaats van lukraak alle logs in te lezen. Koppel elke detectie-use-case aan een concreet respons-playbook met heldere beslisbevoegdheid: mag de MDR-partner midden in de nacht zelfstandig een server of gebruikersaccount isoleren, of pas na telefonisch akkoord?

```text safe
SOC/SIEM/SOAR Architectuur- en RACI-sjabloon
1. Bronnen en Telemetrie (Prioriteit 1):
   - Identity    : Entra ID / Active Directory (aanmeldingen, rolwijzigingen)
   - Endpoints   : EDR-agent op werkplekken en servers
   - Netwerk     : Firewall, VPN, Reverse Proxy, DNS-queries
   - Cloud/SaaS  : M365 Audit Logs, Cloud Control Plane (Azure/AWS)

2. Automatisering (SOAR Playbooks):
   - Verrijking  : Automatisch opzoeken IP-reputatie, gebruikersrol, asset-kritikaliteit
   - Indamming   : [Auto] Sessie intrekken + account blokkeren bij Impossible Travel + MFA-bypass
   - Indamming   : [Goedkeuring] Host-isolatie voor Tier-0 servers (Domain Controllers, ERP)

3. Samenwerkingsafspraken (SLA & Mandaat):
   - MTTD (Detectie)   : <= 15 minuten voor Kritieke meldingen (P1)
   - MTTR (Indamming)  : <= 30 minuten voor P1 via pre-approved isolatiemandaat
   - Escalatieketen    : MDR Analist -> 24/7 Piketdienst IT -> CISO / Crisismanager
   - Datasoevereiniteit: SIEM-opslag binnen de EU, eigendom van data bij de klant
```

## Voorbeeld

Een middelgrote Nederlandse onderwijsinstelling (450 medewerkers, 6.000 studenten) kiest voor een hybride model: een eigen cloud-SIEM (klanteigendom) gekoppeld aan een externe Nederlandse MDR-partner voor 24/7 monitoring en eerste indamming.

```text output
SOC/MDR-ontwerp - ROC Horizon (450 fte, 6.000 studenten)
Model      : Co-managed (SIEM in eigen Azure-tenant, 24/7 MDR-analisten extern)
Logbronnen : Entra ID, M365, EDR (werkplekken/servers), Fortigate firewalls

Mandaatmatrix buiten kantoortijd (18:00 - 08:00 en weekend):
- Werkplek/studentlaptop met ransomware-gedrag -> MDR isoleert direct (Pre-approved)
- Gebruikersaccount met verdachte inbox-regel  -> SOAR trekt sessies in & blokkeert
- Domain Controller / Studentenadministratie   -> MDR belt 24/7 piketdienst binnen 10 min

Maandelijkse sturing:
- Tuning-overleg om false positives onder 10% te houden
- Elk kwartaal 1 gesimuleerde aanval (purple team test) om detectieketen te verifiëren
- Kostenbesparing t.o.v. eigen 24/7 SOC: circa 65% lagere jaarlijkse exploitatielasten
```

## Veelvoorkomende fouten

- **Alle mogelijke logs ongedifferentieerd inlezen**: zonder filtering exploderen de SIEM-innamekosten (per GB/dag) en verdrinken analisten in ruis.
- **Geen vooraf goedgekeurd isolatiemandaat afspreken**: als een MDR-partner om 03:00 uur eerst telefonisch akkoord moet vragen voor het isoleren van een besmette laptop, heeft ransomware al vrij spel.
- **SIEM-omgeving op naam van de leverancier zetten**: bij een contractwissel raakt de organisatie haar historische logs, opgebouwde detectieregels en bewijslast kwijt.
- **SOAR-acties zonder uitzonderingslijst activeren**: automatische blokkades op kritieke service-accounts of de eigen beheergateway kunnen een zelfgeïnduceerde storing veroorzaken.

## Controle achteraf

- Controleer of het eigendom van de SIEM-data, detectieregels en logretentie (minimaal 6 tot 12 maanden) contractueel bij de organisatie ligt.
- Verifieer de volledige escalatieketen met een realistische testmelding buiten kantoortijd (inclusief bereikbaarheid van de interne piketdienst).
- Toets of voor alle Tier-0 systemen en service-accounts expliciete uitzonderingen of goedkeuringsstappen in de SOAR-playbooks zijn opgenomen.
- Controleer of de ingelezen logbronnen daadwerkelijk zijn gekoppeld aan actieve detectieregels en niet alleen passief worden opgeslagen.
---
id: ontwerp-vulnerability-management-proces-ontwerp
title: Vulnerability Management-architectuur ontwerpen: scannen, prioriteren (CVSS/EPSS) en SLA's
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader voor een risicogestuurd Vulnerability Management-proces met geauthenticeerd scannen, prioritering via CVSS, EPSS en KEV, en realistische herstel-SLA's.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Beheer]
tags: [vulnerability-management, cvss, epss, kev, patchmanagement, scannen, sla, risicoprioritering]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, ontwerp-soc-siem-soar-samenwerking, ontwerp-supply-chain-security-sbom-ontwerp, ontwerp-audit-readiness-bewijsstukken-dossier]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke week komen honderden nieuwe softwarekwetsbaarheden (CVE's) uit. Een team dat blind op elke hoge CVSS-score probeert te patchen, raakt overbelast terwijl actief misbruikte lekken op internet-facing systemen blijven liggen. Een goed ontworpen Vulnerability Management-architectuur combineert betrouwbare asset-detectie met risicogestuurde prioritering en heldere herstel-SLA's.

## Ontwerpprincipes en afwegingen

Effectief kwetsbaarheidsbeheer rust op vier pijlers: volledige zichtbaarheid (asset discovery), diepgaande detectie (geauthenticeerde scans of agents), contextuele prioritering en verifieerbaar herstel. Gebruik niet alleen de statische CVSS-score (technische ernst), maar combineer deze met EPSS (Exploit Prediction Scoring System: kans op misbruik binnen 30 dagen), de CISA KEV-lijst (aantoonbaar actief misbruikt) en de blootstelling van het systeem (internet-facing vs. intern).

| Prioriteitsklasse | Criteria (combinatie van factoren) | Richtlijn Herstel-SLA | Escalatie bij overschrijding |
| --- | --- | --- | --- |
| P1 - Noodpatch (Zero-day / Actief) | In CISA KEV of NCSC-advies High/High + internet-facing | Binnen 24 tot 72 uur | Directe noodwijziging (eCAB) en mitigatie via WAF/uitschakelen |
| P2 - Hoog risico | CVSS >= 7,0 en EPSS >= 10%, of intern kroonjuweel met exploit | Binnen 14 dagen | Melding aan systeem-eigenaar en Security Officer |
| P3 - Gemiddeld risico | CVSS 4,0 - 6,9 of CVSS >= 7,0 met lage EPSS (< 10%) intern | Binnen 30 dagen | Meenemen in reguliere maandelijkse patchcyclus |
| P4 - Laag risico | CVSS < 4,0, geen publieke exploit, intern geisoleerd | Binnen 90 dagen of bij release | Regulier onderhoud of formele risicoacceptatie |

## Aanpak en sjabloon

Richt een gesloten keten in waarbij scanresultaten automatisch worden verrijkt met CMDB-eigenaarschap en direct landen in het reguliere ticketsysteem van beheer- of ontwikkelteams. Een los PDF-rapport per e-mail leidt zelden tot structurele opvolging.

```text safe
Vulnerability Management Ontwerpblauwdruk (sjabloon)
1. Scanarchitectuur (hybride dekking):
   - Externe perimeter : Wekelijkse ongeauthenticeerde scan op alle publieke IP's/domeinen
   - Interne servers   : Dagelijkse/wekelijkse agent-based scan (voorkomt netwerkbelasting)
   - Netwerk/OT/IoT    : Passieve detectie of geplande netwerkscan buiten productietijd
   - Containers/Code   : SAST/SCA-scan in CI/CD-pipeline voorafgaand aan deployment

2. Prioriteringsformule:
   Risicoscore = Technische ernst (CVSS) + Misbruikkans (EPSS/KEV) + Asset-kritikaliteit

3. Uitzonderings- en Mitigatieproces (Compensating Controls):
   - Kan een patch niet tijdig (bijv. legacy applicatie)?
   - Leg tijdelijke mitigatie vast (WAF-regel, microsegmentatie, functie uitschakelen)
   - Formele risicoacceptatie: max 90 dagen geldig, getekend door systeemeigenaar + CISO

4. Verificatie:
   - Automatische herscan binnen 24 uur na sluiten van het patchticket
```

## Voorbeeld

Een Nederlands productiebedrijf (MKB+, 300 werkplekken, 85 servers, eigen klantportaal) vervangt maandelijkse handmatige scans door een agent-based kwetsbaarheidsplatform gekoppeld aan de CMDB en Jira.

```text output
Kwetsbaarheidsrapportage na herontwerp - MetaalTech BV
Totaal openstaande CVE's (ruw) : 1.420 bevindingen over 385 assets

Na risicogestuurde prioritering (CVSS + EPSS + KEV + Asset-tag):
- P1 (Nood - 72u)  :  3 bevindingen (VPN-gateway CVE in CISA KEV + 2x webportal)
- P2 (Hoog - 14d)  : 28 bevindingen (Windows/Linux kernel & OpenSSL op servers)
- P3 (Middel - 30d): 189 bevindingen (reguliere maandpatch via Intune/WSUS/Ansible)
- P4 (Laag - 90d)  : 1.200 bevindingen (informatief of zonder exploitpad)

Resultaat na 3 maanden:
- Gemiddelde hersteltijd P1-lekken gedaald van 19 dagen naar 36 uur
- Beheerteam besteedt 60% minder tijd aan het uitzoeken van irrelevante CVE's
- 100% van de uitzonderingen (2 legacy PLC-beheer-pc's) voorzien van vervaldatum
  en netwerkisolatie als compenserende maatregel
```

## Veelvoorkomende fouten

- **Alleen ongeauthenticeerd scannen**: zonder credentials of agents ziet de scanner alleen open netwerkpoorten en mist hij kwetsbare bibliotheken, ontbrekende OS-patches en lokale software.
- **Blind sturen op ruwe CVSS-scores**: een CVSS 9.8 op een volledig geïsoleerde testserver krijgt dan onterecht hogere prioriteit dan een actief misbruikte CVSS 7.5 op de externe VPN-gateway.
- **Geen eigenaarschap per asset in de CMDB**: bevindingen blijven onopgelost liggen omdat niemand weet welk team verantwoordelijk is voor een specifieke server of applicatie.
- **Permanente uitzonderingen toestaan zonder herbeoordeling**: een tijdelijke ontheffing zonder vervaldatum verandert ongemerkt in een blijvend beveiligingsgat.

## Controle achteraf

- Vergelijk het aantal gescande assets maandelijks met de CMDB, Active Directory/Entra ID en EDR-console om blinde vlekken (shadow IT) op te sporen.
- Controleer of de scan-accounts met minimale leesrechten (least privilege) zijn ingericht en via een wachtwoordkluis periodiek worden geroteerd.
- Verifieer met steekproeven of gesloten hersteltickets daadwerkelijk door een geautomatiseerde herscan als opgelost zijn bevestigd.
- Toets of de herstel-SLA's en het escalatieproces bij een NCSC High/High-advies minimaal eenmaal per jaar zijn getest.
---
id: ontwerp-dlp-data-loss-prevention-ontwerp
title: Data Loss Prevention (DLP) ontwerpen voor e-mail, cloudopslag en endpoints
category: ontwerp
subcategory: Securityarchitectuur
description: Praktisch architectuurontwerp voor Data Loss Prevention (DLP) over e-mail, cloudopslag en endpoints, gekoppeld aan dataclassificatie en een gefaseerde uitrol.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Compliance]
tags: [dlp, data-loss-prevention, dataclassificatie, avg, privacy, datalek, endpoint, cloudopslag]
wp: [P2-K1-W1, P2-K2-W1]
related: [data-classificatie-retentieplan, ontwerp-databescherming-encryptie-at-rest-in-transit, ontwerp-beveiligingsarchitectuur-defense-in-depth-lagen, ontwerp-audit-readiness-bewijsstukken-dossier]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Datalekken ontstaan in de praktijk vaak door menselijke fouten: een medewerker mailt per ongeluk een Excel-lijst met BSN-nummers naar een verkeerde ontvanger, deelt een SharePoint-map publiekelijk of kopieert vertrouwelijke documenten naar een privé-USB-stick of onbeheerde AI-tool. Data Loss Prevention (DLP) voorkomt ongeoorloofde gegevensstroom door gevoelige data te herkennen en tijdig te waarschuwen of te blokkeren.

## Ontwerpprincipes en afwegingen

DLP faalt bijna altijd wanneer een organisatie probeert om direct alles te blokkeren zonder voorafgaande dataclassificatie. Een effectief DLP-ontwerp combineert drie detectiemethoden: gevoelige informatietypen (zoals BSN, IBAN, creditcardnummers), gevoeligheidslabels (handmatig of automatisch toegekend) en exacte datamatching (fingerprinting van specifieke klant- of patiëntbestanden). Kies per kanaal de juiste balans tussen gebruikersvriendelijkheid (Policy Tips) en harde blokkade.

| DLP-kanaal | Typische datalek-risico's | Aanbevolen maatregel per risiconiveau |
| --- | --- | --- |
| E-mail (Exchange/SMTP) | Verkeerde externe ontvanger, bulkexport persoonsgegevens | Waarschuwing (Policy Tip) bij 1-5 records; blokkade met motivatie-override of goedkeuring bij >5 |
| Cloudopslag (SharePoint/OneDrive/Teams) | Anonieme deellinks ("Iedereen met link"), gasttoegang | Automatisch blokkeren van externe deellinks op bestanden met label Vertrouwelijk/Geheim |
| Endpoints (Windows/macOS) | Kopiëren naar USB, upload via browser naar privé-cloud/AI, printen | Audit en waarschuwing voor printen; blokkeren van USB-opslag en uploads naar niet-goedgekeurde domeinen |
| Cloud Apps (CASB / Proxy) | Shadow IT-opslag, onbeheerde SaaS-koppelingen | Real-time sessiecontrole: blokkeer downloads op onbeheerde (privé) apparaten |

## Aanpak en sjabloon

Start altijd met maximaal drie tot vijf hoog-risico scenario's (bijvoorbeeld BSN-nummers, financiële betaalbestanden en documenten met het label Strikt Vertrouwelijk). Voer elk beleid eerst in simulatiemodus uit om valse meldingen te verwijderen voordat je blokkades activeert.

```text safe
Gefaseerd DLP-ontwerpsjabloon (4-stappenmodel)
Stap 1 - Fundament (Classificatie & Inventarisatie):
  - Koppel DLP aan 4 vaste labels: Openbaar, Intern, Vertrouwelijk, Strikt Vertrouwelijk
  - Definieer Nederlands/EU-specifieke patronen: BSN (11-proef), IBAN, paspoortnummer

Stap 2 - Simulatie / Audit-fase (30 dagen):
  - Schakel regels in zonder gebruikers te hinderen
  - Analyseer top-10 false positives (bijv. ordernummers die op BSN lijken)
  - Stem uitzonderingen af voor legitieme ketenpartners (bijv. salarisverwerker)

Stap 3 - Coaching-fase (Policy Tips + Override met motivatie):
  - Toon direct in e-mail/browser waarom een actie risicovol is
  - Gebruiker mag bij zakelijke noodzaak doorgaan na invullen reden (wordt gelogd)

Stap 4 - Handhaving & Opvolging (Block):
  - Harde blokkade op: >10 BSN-nummers extern mailen zonder versleuteling,
    kopiëren van 'Strikt Vertrouwelijk' naar USB, anoniem delen van klantmappen
  - Koppel hoog-risico DLP-alerts aan SIEM/SOC en Privacy Officer (FG)
```

## Voorbeeld

Een Nederlandse jeugdzorgorganisatie (400 medewerkers) wil het aantal bij de Autoriteit Persoonsgegevens te melden datalekken drastisch verlagen door DLP in te richten binnen Microsoft 365 en op beheerde Windows-laptops.

```text output
DLP-architectuur - Stichting Jeugdhulp Midden (400 fte)
Scope kanalen : Exchange Online, SharePoint/Teams, Windows 11 Endpoints (Intune)

Actieve DLP-beleidsregels (na 30 dagen tuning):
1. BSN & Medische termen (E-mail):
   - 1 tot 4 treffers extern  -> Policy Tip + verplicht veilig mailen (Zivver/OME)
   - >= 5 treffers extern     -> Automatische blokkade + melding aan Privacy Officer
2. Label 'Vertrouwelijk - Cliëntdata' (SharePoint/OneDrive):
   - Extern delen geblokkeerd voor iedereen buiten goedgekeurde zorgdomeinen
3. Endpoint DLP (Laptops):
   - Uploaden van gelabelde bestanden naar niet-goedgekeurde AI/cloud-sites geblokkeerd
   - Schrijven naar niet-versleutelde USB-sticks volledig geblokkeerd

Resultaat na 6 maanden:
- 47 incidentele foutieve e-mails met cliëntgegevens voorkomen door Policy Tips
- Aantal externe datalekken via e-mail gedaald met 82%
- False-positive percentage na 11-proef + trefwoordcombinatie gedaald van 41% naar 4%
```

## Veelvoorkomende fouten

- **DLP starten op basis van losse reguliere expressies zonder context**: een 9-cijferig getal zonder 11-proef en begeleidende trefwoorden (zoals "BSN" of "burgerservicenummer") genereert duizenden valse meldingen.
- **Direct op harde blokkade zetten zonder overleg met de business**: als legitieme HR- of financiële processen vastlopen, gaan medewerkers schaduwroutes gebruiken (zoals foto's maken met privételefoons).
- **Alleen e-mail beschermen en browser-uploads vergeten**: gevoelige documenten lekken tegenwoordig net zo vaak via drag-and-drop naar publieke cloudopslag of generatieve AI-diensten.
- **Geen opvolgproces inrichten voor DLP-meldingen**: waarschuwingen en overrides die niemand periodiek bekijkt, bieden slechts schijnveiligheid.

## Controle achteraf

- Test alle actieve DLP-regels met synthetische testbestanden (fictieve maar syntactisch geldige BSN/IBAN-patronen) over elk kanaal: e-mail, cloudopslag, browser-upload en USB.
- Controleer of legitieme versleutelde verzendmethoden (zoals een beveiligde e-mailgateway) correct zijn opgenomen als toegestane route om werkprocessen niet te blokkeren.
- Verifieer met de Functionaris Gegevensbescherming (FG) dat de DLP-logging zelf voldoet aan AVG-eisen (geen overmatige opslag van volledige bestandsinhoud en passende bewaartermijn).
- Evalueer maandelijks de ingevulde override-motivaties om regels bij te stellen of gerichte awareness-training aan te bieden.
---
id: ontwerp-break-glass-noodaccounts-ontwerp
title: Break-glass noodtoegangsaccounts ontwerpen, bewaken en periodiek testen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijnen voor het veilig inrichten, fysiek opslaan, continu bewaken en periodiek testen van break-glass noodaccounts om een volledige tenant- of infrastructuur-lock-out te voorkomen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Identity]
tags: [break-glass, noodaccounts, iam, entra-id, active-directory, lock-out, mfa, continuiteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-privileged-access-paw-bastion, zero-trust-architectuur-ontwerp-principes, ontwerp-logging-siem-architectuur-klein-middelgroot, ontwerp-nis2-zorgplicht-technische-maatregelen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een foutieve Conditional Access-regel, een storing bij de federatieve Identity Provider (ADFS/Okta), een verlopen certificaat of een ransomware-aanval op het on-premises Active Directory kan ertoe leiden dat geen enkele beheerder meer kan inloggen. Break-glass noodaccounts bieden een onafhankelijk, streng beveiligd noodpad om in crisissituaties toch volledige beheertoegang te behouden.

## Ontwerpprincipes en afwegingen

Een goed break-glass ontwerp lost twee tegengestelde risico's tegelijk op: het account moet altijd werken wanneer reguliere authenticatie faalt, maar mag nooit een zwakke achterdeur vormen voor aanvallers. Daarom zijn minimaal twee onafhankelijke noodaccounts nodig (zodat een enkel defect of lopende wachtwoordrotatie geen uitval veroorzaakt), volledig losgekoppeld van federatie, reguliere telefoons en dagelijkse beheerwerkzaamheden.

| Ontwerpeis | Aanbevolen invulling | Waarom dit cruciaal is |
| --- | --- | --- |
| Aantal en domein | Minimaal 2 cloud-only accounts (`*.onmicrosoft.com` of lokaal root) | Voorkomt afhankelijkheid van eigen DNS, ADFS of on-premises AD |
| Authenticatie (MFA) | FIDO2-hardware sleutel (bijv. YubiKey) per account, geen SMS/app | Bestand tegen phishing, werkt zonder mobiel netwerk of medewerkerstelefoon |
| Beleidsuitzonderingen | Uitsluiten van Conditional Access en PIM-goedkeuring | Voorkomt lock-out door een foute CA-regel of uitval van PIM |
| Opslag inloggegevens | Gesplitste kennis (4-ogenprincipe) in brandwerende kluizen | Geen enkele individuele medewerker kan ongemerkt het account gebruiken |
| Bewaking (Alerting) | P1-alarm bij elke aanmeldpoging (geslaagd én mislukt) | Directe detectie van misbruik binnen enkele minuten |

## Aanpak en sjabloon

Richt break-glass accounts in voor elke kritieke besturingslaag (Identity Provider, Cloud-platform, Hypervisor/Back-up en Firewall/Core-netwerk). Koppel de accounts aan een onveranderlijk, geautomatiseerd waarschuwingskanaal dat buiten de eigen e-mailomgeving om werkt (bijvoorbeeld SMS/oproep via extern incidentplatform en SIEM-alert).

```text safe
Break-glass Ontwerp- en Beheerprotocol (sjabloon)
1. Accountconfiguratie (voorbeeld Cloud IdP):
   - Naamgeving     : Neutrale, niet-voorspelbare naam (niet 'admin-nood')
   - Roltoewijzing  : Permanent Global Administrator / Root (geen PIM-activatie nodig)
   - Wachtwoord     : Minimaal 24 willekeurige tekens, nooit opgeslagen in browser/Excel
   - MFA-methode    : 2 aparte FIDO2-sleutels opgeslagen op 2 fysiek gescheiden locaties
   - Verloopbeleid  : Wachtwoord verloopt niet automatisch (voorkomt onbruikbaarheid)

2. Fysieke opslag (4-ogenprincipe):
   - Envelop A (Kluis locatie 1 - Directie) : Gebruikersnaam + eerste helft wachtwoord + FIDO2-sleutel 1
   - Envelop B (Kluis locatie 2 - CISO/IT)  : Tweede helft wachtwoord + PIN van FIDO2-sleutel 1
   - Verzegeling met uniek zegelnummer, geregistreerd in kluislogboek

3. Monitoring & Respons:
   - SIEM-regel     : Alert op ELKE Sign-in, wachtwoordwijziging of rolwijziging van BG-account
   - Notificatie    : Direct naar SOC/MDR, CISO en Hoofd IT (ook via extern SMS/telefoonkanaal)

4. Test- en Rotatiecyclus:
   - Elk kwartaal   : Gecontroleerde inlogtest (account 1 in Q1/Q3, account 2 in Q2/Q4)
   - Na elk gebruik : Direct wachtwoord roteren, sessies intrekken en kluizen opnieuw verzegelen
```

## Voorbeeld

Een Nederlandse gemeente (900 medewerkers) richt twee break-glass accounts in voor Microsoft Entra ID en één lokaal noodaccount voor het on-premises back-upcluster, zodat beide lagen onafhankelijk herstelbaar blijven na een cyberincident.

```text output
Break-glass Inventaris & Testresultaat - Gemeente Vechtdal
Accounts in beheer:
- BG-Cloud-01 : Entra ID Global Admin (cloud-only), FIDO2-sleutel in kluis Gemeentehuis
- BG-Cloud-02 : Entra ID Global Admin (cloud-only), FIDO2-sleutel in kluis Brandweerkazerne
- BG-Backup-01: Lokale superadmin op immutable back-up appliance (buiten AD-domein)

Kwartaaltest Q3 (BG-Cloud-01, vooraf aangemeld bij SOC):
- 10:02 uur : Zegels gecontroleerd door CISO en Teamleider IT (nummers komen overeen)
- 10:05 uur : Succesvolle aanmelding met wachtwoord + FIDO2-sleutel vanaf schoon beheerstation
- 10:07 uur : SOC-piket ontvangt P1-alert en belt binnen 2 minuten ter verificatie (Geslaagd)
- 10:12 uur : Sessie afgesloten, wachtwoord geroteerd, nieuwe verzegelde enveloppen opgeborgen
- Conclusie : Noodtoegang en detectieketen volledig aantoonbaar functioneel
```

## Veelvoorkomende fouten

- **Break-glass accounts zonder MFA inrichten**: hoewel een uitzondering op Conditional Access nodig is, maakt het volledig weglaten van MFA het account extreem kwetsbaar; gebruik altijd een hardware FIDO2-sleutel die niet afhankelijk is van telefoons of apps.
- **Koppelen aan een persoonlijk telefoonnummer of e-mailadres**: als de betreffende beheerder uit dienst gaat of op vakantie is, werkt de noodtoegang niet meer.
- **Nooit testen tot het echt misgaat**: een vergeten PIN, een gewijzigd platformbeleid of een ongemerkt verlopen account komt dan pas aan het licht midden in een grote storing.
- **Vergeten het wachtwoord te roteren na gebruik of vertrek van een medewerker**: zodra een medewerker met kennis van het noodwachtwoord uit dienst treedt, moet rotatie verplicht onderdeel zijn van de offboarding-checklist.

## Controle achteraf

- Verifieer in het logboek van de Identity Provider en het SIEM of een daadwerkelijke testaanmelding binnen enkele minuten een hoog-prioriteit alert triggert.
- Controleer of de break-glass accounts expliciet zijn uitgesloten van alle bestaande en nieuw aangemaakte Conditional Access- en geo-blocking-regels.
- Inspecteer halfjaarlijks de fysieke zegelnummers van de kluisenveloppen op beide locaties en vergelijk deze met het registratielogboek.
- Controleer of het draaiboek voor het activeren van break-glass accounts ook offline (op papier in de kluis) beschikbaar is voor het geval de interne wiki onbereikbaar is.
---
id: ontwerp-supply-chain-security-sbom-ontwerp
title: Software supply chain security ontwerpen met SBOM, artefactverificatie en leverancierseisen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader om software- en ketenrisico's te beheersen via Software Bill of Materials (SBOM), cryptografische artefactverificatie en toetsbare leverancierseisen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, DevSecOps]
tags: [supply-chain, sbom, cyclonedx, spdx, slsa, artefactverificatie, leveranciersrisico, devsecops]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ketenafhankelijkheden-derden-risico, ontwerp-nis2-zorgplicht-technische-maatregelen, ontwerp-vulnerability-management-proces-ontwerp, ontwerp-security-by-design-review-poorten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne IT-systemen bestaan voor 70 tot 90 procent uit externe open-source bibliotheken, container-images en leverancierssoftware. Incidenten zoals Log4Shell, SolarWinds en gecompromitteerde npm/PyPI-pakketten tonen aan dat een zwakke schakel bij een leverancier direct de eigen productieomgeving kan raken. Dit artikel beschrijft hoe je software supply chain security structureel verankert in je IT- en inkoopontwerp.

## Ontwerpprincipes en afwegingen

Supply chain security draait om twee vragen: wat zit er precies in onze software (transparantie via SBOM) en kunnen we bewijzen dat het niet onderweg is gemanipuleerd (integriteit via signing en herkomstbewijs/provenance)? Voor eigen ontwikkeling bouw je dit in de CI/CD-pipeline (bijvoorbeeld volgens het SLSA-raamwerk); voor ingekochte SaaS- en maatwerksoftware leg je het vast als harde inkoop- en oplevereis.

| Component | Doel in het ontwerp | Standaard / Praktijkvoorbeeld |
| --- | --- | --- |
| SBOM (Software Bill of Materials) | Volledige stuklijst van directe en transitieve bibliotheken | CycloneDX of SPDX (JSON-formaat) per release |
| Artefact-ondertekening (Signing) | Bewijzen dat container-images/binaries van vertrouwde bron komen | Sigstore Cosign, PGP of code-signing certificaten |
| Private Artifact Registry | Voorkomen dat builds direct van publiek internet ongeteste packages trekken | Interne proxy-registry met quarantaine en pinning |
| Leverancierseisen (TPRM) | Aantoonbare beveiliging bij derde partijen en meldtijd bij incidenten | ISO 27001 / SOC 2 Type II, SBOM-levering, 24u-meldplicht |

## Aanpak en sjabloon

Richt een centrale SBOM-opslagplaats in (zoals Dependency-Track) waarin zowel zelfgebouwde applicaties als door leveranciers aangeleverde SBOM's worden ingelezen. Koppel deze opslag aan kwetsbaarheidsfeeds (OSV/NVD), zodat je bij een nieuwe zero-day binnen minuten weet welke applicaties en leveranciers geraakt zijn.

```text safe
Software Supply Chain Ontwerpeisen (sjabloon voor CI/CD & Inkoop)
1. Eigen software & CI/CD-pipeline:
   - Lockfiles verplicht (pinning op exacte versie + cryptografische hash)
   - Geautomatiseerde SBOM-generatie (CycloneDX) bij elke productiebuild
   - Cryptografische ondertekening van container-images en build-artefacten
   - Admission Controller in Kubernetes/productie weigert ongetekende images

2. Inkoop & Leveranciers (opnemen in PvE / SLA):
   - Leverancier levert bij elke major/minor release een actuele SBOM (CycloneDX/SPDX)
   - Leverancier past aantoonbaar MFA en gescheiden build-omgevingen toe
   - Contractuele meldplicht binnen 24 uur bij vermoeden van supply chain incident
   - Recht op inzage in recente pentest-samenvatting en SOC 2 / ISO 27001-verklaring

3. Operationele opvolging:
   - Centrale SBOM-database koppelen aan Vulnerability Management (dagelijkse CVE-match)
   - Automatisch blokkeren van nieuwe deployments met bekende kritieke (KEV) libraries
```

## Voorbeeld

Een middelgrote Nederlandse zorgverzekeraar (350 medewerkers, eigen klantportaal op Kubernetes en 18 kritieke SaaS/softwareleveranciers) implementeert supply chain controles om te voldoen aan DORA en NIS2.

```text output
Supply Chain Security Implementatie - ZorgZeker Nederland
Eigen ontwikkelstraat (12 microservices):
- CI/CD genereert bij elke release een CycloneDX SBOM en ondertekent het
  container-image met Cosign; Kubernetes weigert ongetekende images automatisch.
- Alle npm/Maven-pakketten lopen via een interne Nexus-proxy met 7 dagen
  afkoelperiode (quarantaine) voor gloednieuwe pakketversies.

Leveranciersbeheer (18 kritieke leveranciers):
- 14 van 18 leveranciers leveren inmiddels per release een SBOM aan;
  voor de overige 4 zijn compenserende netwerk- en WAF-controles actief.
- Praktijktest bij nieuwe kritieke OpenSSL-kwetsbaarheid:
  Inventarisatie van geraakte applicaties duurde 8 minuten (voorheen 4 dagen).
```

## Veelvoorkomende fouten

- **SBOM's opvragen maar als losse bestanden in een map bewaren**: zonder geautomatiseerde import in een analysetool biedt een SBOM geen snelheid bij een nieuwe zero-day.
- **Alleen directe afhankelijkheden controleren**: de meeste kwetsbaarheden zitten twee of drie lagen diep in transitieve (indirecte) bibliotheken.
- **Public registries blind vertrouwen met zwevende versienummers (`latest` of `^1.2`)**: een gecompromitteerde minor-update wordt dan ongemerkt meegebouwd in productie.
- **Open-source en commerciële leveranciers verschillend behandelen**: ook gesloten leverancierssoftware bevat open-source componenten en vereist daarom dezelfde transparantie- en patchafspraken.

## Controle achteraf

- Controleer of de deployment-omgeving een test-image zonder geldige digitale handtekening daadwerkelijk weigert uit te rollen.
- Simuleer een fictieve zero-day in een veelgebruikte bibliotheek en meet hoe snel het team alle getroffen interne applicaties en leveranciers kan aanwijzen.
- Verifieer of in de standaard inkoopvoorwaarden (PvE) concrete eisen staan voor SBOM-levering, kwetsbaarheidsmelding en externe toegang door leveranciers.
- Toets of build-servers en CI/CD-runners zelf zijn voorzien van minimale rechten, tijdelijke (ephemeral) runners en gescheiden geheimenbeheer.
---
id: ontwerp-cryptografie-algoritmen-quantum-readiness
title: Cryptografisch beleid ontwerpen: sleutellengtes, crypto-agility en voorbereiding op post-quantum
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijnen voor een toekomstbestendig cryptografisch beleid met actuele algoritmestandaarden, sleutelbeheer, crypto-agility en een groeipad naar Post-Quantum Cryptografie (PQC).
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Cryptografie]
tags: [cryptografie, post-quantum, pqc, crypto-agility, tls, pki, sleutelbeheer, hsm]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-databescherming-encryptie-at-rest-in-transit, ontwerp-nis2-zorgplicht-technische-maatregelen, data-classificatie-retentieplan, ontwerp-supply-chain-security-sbom-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cryptografie beschermt vertrouwelijkheid en integriteit van data in transit en at rest, maar algoritmen verouderen. De opkomst van cryptografisch relevante quantumcomputers vormt vooral een bedreiging voor asymmetrische cryptografie (RSA, ECC) en voor gegevens met een lange bewaartermijn via het "Harvest Now, Decrypt Later"-scenario. Een gestructureerd cryptografisch beleid voorkomt verouderde protocollen en maakt systemen tijdig wendbaar (crypto-agile).

## Ontwerpprincipes en afwegingen

Een goed cryptografisch ontwerp maakt onderscheid tussen symmetrische versleuteling (zoals AES-256, dat met grotere sleutels goed bestand blijft tegen quantumalgoritmen zoals Grover) en asymmetrische cryptografie voor sleuteluitwisseling en handtekeningen (RSA/ECDSA, kwetsbaar voor het algoritme van Shor). De kern van voorbereiding is niet om vandaag al eigen experimentele cryptografie te bouwen, maar om **crypto-agility** te ontwerpen: het kunnen wisselen van algoritmen en certificaten via configuratie zonder herontwerp van applicaties.

| Toepassing | Huidige norm (minimaal) | Uitfaseren / Verboden | Post-Quantum (PQC) richting |
| --- | --- | --- | --- |
| Transportbeveiliging | TLS 1.3 (of strikt TLS 1.2 met AEAD/PFS) | SSLv3, TLS 1.0, TLS 1.1, RC4, 3DES | Hybride sleuteluitwisseling (bijv. X25519 + ML-KEM) |
| Symmetrische encryptie (at rest) | AES-256-GCM of ChaCha20-Poly1305 | DES, 3DES, AES-ECB, AES-128 voor lange retentie | AES-256 blijft quantum-bestendig |
| Asymmetrische handtekeningen / PKI | RSA >= 3072 bit of ECDSA P-256/P-384 | RSA 1024/2048 (voor lange geldigheid), SHA-1 | NIST-standaarden: ML-DSA (Dilithium), SLH-DSA |
| Hashing & Wachtwoorden | SHA-256 / SHA-3; Argon2id voor wachtwoorden | MD5, SHA-1, ongesalted hashes | SHA-384 / SHA-512 voor lange integriteit |

## Aanpak en sjabloon

Start met een Cryptographic Bill of Materials (CBOM): breng in kaart waar certificaten, VPN-tunnels, TLS-eindpunten, HSM's en versleutelde archieven zich bevinden. Prioriteer vervolgens systemen die data verwerken met een geheimhoudingsplicht van 10 jaar of langer (zoals medische dossiers, overheidsarchieven en intellectueel eigendom).

```text safe
Cryptografisch Beleid & PQC-Roadmap (ontwerpsjabloon)
1. Inventarisatie (CBOM - Cryptographic Bill of Materials):
   - Asset / Dienst     : [bijv. Externe VPN-gateway, EPD-database, Interne PKI]
   - Gebruikt algoritme : [bijv. TLS 1.2 RSA-2048, AES-256-GCM]
   - Data-houdbaarheid  : [Kort <2 jr | Middel 2-10 jr | Lang >10 jr (HNDL-risico)]
   - Crypto-agility     : [Hoog: config-wijziging | Laag: hardcoded/legacy hardware]

2. Sleutel- en Certificaatbeheer:
   - Geautomatiseerde certificaatrotatie (ACME / SCEP / EST), max looptijd <= 90-398 dagen
   - Private keys voor Root/Issuing CA en kritieke data opslaan in HSM of Cloud KMS
   - Strikte scheiding tussen encryptiesleutels en versleutelde data/back-ups

3. Gefaseerde PQC-transitie (volgens AIVD/NCSC/NIST-advies):
   - Fase 1 (Nu)      : Uitfaseren legacy (TLS 1.0/1.1, SHA-1, RSA <3072); CBOM opstellen
   - Fase 2 (1-2 jr)  : Hybride PQC activeren op externe TLS/VPN voor lang houdbare data
   - Fase 3 (3-5 jr)  : Migratie PKI en software-signing naar gestandaardiseerde PQC
```

## Voorbeeld

Een Nederlandse ziekenhuisorganisatie bewaart patiëntgegevens wettelijk minimaal 20 jaar. Omdat onderschept netwerkverkeer over externe koppelingen vandaag kan worden opgeslagen om later te ontsleutelen, stelt de architect een cryptografiebeleid en CBOM op.

```text output
Cryptografie- en PQC-plan - Streekziekenhuis IJsseldelta
Inventarisatie (CBOM) top-3 prioriteiten:
1. Zorgportaal & Zorgverleners-VPN (HNDL-risico: Hoog, retentie 20 jaar)
   - Actie nu    : TLS 1.3 afgedwongen, AES-256-GCM, geautomatiseerde certificaatrotatie
   - Actie PQC   : Reverse proxy en VPN-leverancier gevraagd naar hybride ML-KEM roadmap
2. EPD-database & Back-up (At rest, retentie 20 jaar)
   - Status      : Reeds AES-256 met sleutels in on-premises HSM (quantum-bestendig)
3. Interne PKI & Legacy medische koppelvlakken (HL7)
   - Bevinding   : 4 oudere lab-apparaten gebruiken nog TLS 1.1 en RSA-1024
   - Mitigatie   : Geplaatst achter lokale TLS 1.3-terminerende proxy in gesegmenteerd VLAN

Resultaat:
- 100% inzicht in verouderde cryptografie en concrete inkoopeis 'Crypto-agility'
  opgenomen in alle nieuwe aanbestedingen vanaf 2026.
```

## Veelvoorkomende fouten

- **Hardcoded algoritmen of certificaten in applicatiecode**: wanneer een algoritme kwetsbaar blijkt of een certificaat sneller moet roteren, vereist dat dure codewijzigingen in plaats van een configuratie-update.
- **Zelf cryptografische protocollen ontwerpen**: eigen versleutelingsroutines bevatten vrijwel altijd subtiele zwakheden; gebruik uitsluitend bewezen, gestandaardiseerde bibliotheken (OpenSSL, libsodium, platform-KMS).
- **Wachten met inventariseren tot quantumcomputers er zijn**: bij data met een bewaartermijn van 15 tot 20 jaar loopt het "Harvest Now, Decrypt Later"-risico nu al, en een PKI-migratie kost vaak meerdere jaren.
- **Vergeten dat grotere PQC-sleutels netwerk- en prestatie-impact hebben**: post-quantum certificaten en sleuteluitwisselingen zijn groter in bytes, wat bij oudere firewalls of MTU-beperkingen pakketfragmentatie kan veroorzaken.

## Controle achteraf

- Scan alle externe en interne TLS-eindpunten (bijvoorbeeld met testssl of een vulnerability scanner) en verifieer dat TLS 1.0, TLS 1.1 en zwakke ciphers volledig zijn uitgeschakeld.
- Controleer of er een actuele CBOM bestaat met daarin alle certificaten, verloopdatums, gebruikte sleutellengtes en eigenaren.
- Verifieer of voor alle kritieke systemen de versleutelingssleutels (KMS/HSM) gescheiden zijn opgeslagen van de versleutelde data en de back-ups.
- Toets of in het standaard architectuur- en inkoopbeleid een eis voor crypto-agility en ondersteuning voor NIST PQC-standaarden is opgenomen.
---
id: ontwerp-security-by-design-review-poorten
title: Security by Design verankeren in de ontwikkel- en projectlevenscyclus met reviewpoorten
category: ontwerp
subcategory: Governance en advies
description: Praktisch model om Security by Design en Privacy by Design structureel in te bedden in IT-projecten en ontwikkeltrajecten via duidelijke kwaliteits- en reviewpoorten (Security Gates).
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Governance]
tags: [security-by-design, quality-gates, sdlc, threat-modeling, projectarchitectuur, governance, privacy-by-design, review]
wp: [P2-K1-W1, P2-K1-W2]
related: [threat-model-dataflow-vertrouwensgrenzen, iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-supply-chain-security-sbom-ontwerp, ontwerp-pentest-red-team-scope-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beveiliging die pas vlak voor livegang wordt getoetst, leidt bijna altijd tot vertraging, hoge herstelkosten of onverantwoorde risicoacceptatie onder tijdsdruk. Door vaste reviewpoorten (Security Gates) in de project- en ontwikkellevenecyclus op te nemen, wordt beveiliging vanaf het eerste idee meegenomen als gelijkwaardige kwaliteitseis.

## Ontwerpprincipes en afwegingen

Security by Design werkt alleen als de reviewpoorten proportioneel zijn aan het risicoprofiel van een wijziging. Een kleine tekstwijziging op een publieke website vereist geen volledige architectuurreview, terwijl een nieuwe koppeling met een patiëntendossier of identiteitsplatform wel alle poorten moet doorlopen. Door aan de start een snelle risicotriage (Security Intake) te doen, voorkom je bureaucratie en richt je schaarse security-capaciteit op de hoogste risico's.

| Reviewpoort (Gate) | Moment in levenscyclus | Kernactiviteit | Go / No-Go criterium |
| --- | --- | --- | --- |
| Gate 1: Intake & Classificatie | Projectstart / Initiatie | BIV-classificatie, AVG-check (DPIA nodig?), risicoprofiel | Beveiligingseisen en budget zijn vastgesteld |
| Gate 2: Ontwerp & Threat Model | Architectuur- en ontwerpfase | Review PSA/TO, STRIDE threat model, vertrouwensgrenzen | Alle hoge ontwerprisico's hebben een maatregel |
| Gate 3: Bouw & Configuratie | Ontwikkeling / Inrichting | Hardening-check, SAST/SCA/IaC-scans, geheimenbeheer | Geen kritieke kwetsbaarheden of hardcoded secrets |
| Gate 4: Acceptatie & Livegang | Voor productie (Go-Live) | Pentest/beveiligingstest, SIEM-aansluiting, beheeroverdracht | Geen openstaande P1/P2-bevindingen zonder formele mitigatie |

## Aanpak en sjabloon

Koppel de reviewpoorten direct aan bestaande beslismomenten van projectmanagement (zoals PRINCE2-faseovergangen of Agile Release Trains) en Change Management. Maak de criteria vooraf transparant via een korte checklist, zodat projectteams precies weten wat nodig is om een poort te passeren.

```text safe
Security Gate Checklist (ontwerpsjabloon voor projecten)
Projectnaam : [Naam]   | BIV-klasse: [B/I/V]   | Risicoprofiel: [Laag / Midden / Hoog]

[Gate 1 - Initiatie]
- [ ] Systeemeigenaar en verwerkingsverantwoordelijke benoemd
- [ ] Dataclassificatie vastgesteld en DPIA-vooronderzoek uitgevoerd
- [ ] Baseline-eisen (BIO/ISO 27001/NIS2) toegevoegd aan backlog of PvE

[Gate 2 - Ontwerp]
- [ ] Architectuurplaat met netwerkzones en gegevensstromen goedgekeurd
- [ ] Threat model uitgevoerd op alle externe interfaces en authenticatiepaden
- [ ] IAM-model (SSO, MFA, RBAC, geen gedeelde accounts) uitgewerkt

[Gate 3 - Realisatie]
- [ ] Hardening-baseline (CIS) toegepast op servers, cloudresources en databases
- [ ] Geautomatiseerde code-/dependency-/container-scans zonder kritieke fouten
- [ ] Logging aangesloten op centrale SIEM met gedefinieerde retentie

[Gate 4 - Go-Live]
- [ ] Pentest of technische beveiligingstest afgerond; P1/P2-bevindingen opgelost
- [ ] Back-up en herstel succesvol getest in acceptatieomgeving
- [ ] Formeel Go-Live akkoord of tijdelijke risicoacceptatie (max 90 dagen) getekend
```

## Voorbeeld

Een middelgrote Nederlandse woningcorporatie (220 medewerkers) ontwikkelt een nieuw huurdersportaal met iDEAL-betalingen en DigiD/eHerkenning-koppeling. Door de vier reviewpoorten te gebruiken worden twee grote ontwerpfouten vroegtijdig opgelost.

```text output
Security Gate Overzicht - Woningstichting Groenstad (Huurdersportaal)
Risicoprofiel : Hoog (persoonsgegevens, betalingsverkeer, publiek internet)

Verloop per poort:
- Gate 1 (Week 2) : DPIA verplicht gesteld; BIV-niveau B2/I3/V3 vastgesteld.
- Gate 2 (Week 6) : Threat model toont ontbrekende autorisatiecontrole op
                    document-ID's (IDOR-risico) -> direct in API-ontwerp hersteld.
                    Besparing t.o.v. herstel na bouw: circa 3 weken doorlooptijd.
- Gate 3 (Week 14): SCA-scan blokkeert verouderde PDF-library met bekende CVE;
                    CI/CD-pipeline dwingt update af voor deploy naar Acceptatie.
- Gate 4 (Week 18): Externe pentest vindt 0 kritieke en 1 gemiddelde bevinding;
                    na hertest en SIEM-verificatie krijgt portaal formeel Go-Live.
```

## Veelvoorkomende fouten

- **Security pas bij Gate 4 (vlak voor livegang) betrekken**: dan is het ontwerp al gebouwd en leidt elke fundamentele bevinding tot escalatie tussen projectleider en CISO.
- **Zware checklists opleggen aan kleine, laag-risico wijzigingen**: teams gaan het proces omzeilen als een simpele rapportagewijziging weken vertraging oploopt door overbodige formulieren.
- **Geen heldere escalatieroute bij een No-Go**: als een projectleider een No-Go zelfstandig kan negeren zonder bestuurlijke risicoacceptatie, verliezen de reviewpoorten hun gezag.
- **De poorten alleen op papier afvinken zonder technisch bewijs**: een vinkje "logging ingericht" heeft pas waarde als het daadwerkelijk zichtbaar is in het SIEM-dashboard.

## Controle achteraf

- Controleer of de vier reviewpoorten officieel zijn opgenomen in het projectmanagement- en wijzigingsproces (CAB) van de organisatie.
- Verifieer met een steekproef over de laatste drie projecten of Gate 2 (ontwerpreview en threat model) daadwerkelijk vóór de bouwfase heeft plaatsgevonden.
- Toets of eventuele tijdelijke ontheffingen (waivers) bij Gate 4 zijn vastgelegd in het risicoregister met een harde vervaldatum en handtekening van de systeemeigenaar.
- Evalueer halfjaarlijks de doorlooptijd van reviews met projectteams om knelpunten en onnodige vertraging weg te nemen.
---
id: ontwerp-pentest-red-team-scope-ontwerp
title: Penetratietest en Red Teaming opdracht formuleren: scope, Rules of Engagement en opvolging
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerphandleiding om een doelgerichte opdracht voor een penetratietest of Red Team-oefening op te stellen met heldere scope, Rules of Engagement (RoE) en structurele opvolging.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Testing]
tags: [pentest, red-teaming, purple-teaming, rules-of-engagement, scope, beveiligingstest, hertest, compliance]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-security-by-design-review-poorten, ontwerp-soc-siem-soar-samenwerking, ontwerp-audit-readiness-bewijsstukken-dossier, threat-model-dataflow-vertrouwensgrenzen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een penetratietest (pentest) of Red Team-oefening toetst of beveiligingsmaatregelen in de praktijk standhouden tegen realistische aanvallers. Zonder een strak geformuleerde opdracht blijft een test vaak steken in een geautomatiseerde kwetsbaarheidsscan of raakt een kritieke productiedienst onbedoeld verstoord. Dit artikel biedt een helder ontwerp voor het bepalen van de juiste testvorm, scope, spelregels (Rules of Engagement) en opvolging.

## Ontwerpprincipes en afwegingen

Kies de testvorm op basis van de volwassenheid van de organisatie en het concrete leerdoel. Een **pentest** richt zich op het zo volledig mogelijk vinden van kwetsbaarheden binnen een afgebakend systeem (vaak grey-box of white-box voor maximale diepgang per bestede euro). **Red Teaming** toetst juist het detectie- en reactievermogen van het SOC/beheerteam tegen een realistisch doelgerichte aanvaller (kroonjuwelen bereiken). **Purple Teaming** combineert aanval en verdediging direct aan één tafel om detectieregels ter plekke te verbeteren.

| Testvorm | Primair doel | Kennisniveau tester | Wanneer kiezen? |
| --- | --- | --- | --- |
| Black-box pentest | Realistische blik van externe aanvaller zonder voorkennis | Geen voorkennis | Eerste externe indruk, maar minder efficiënt voor diepe logicafouten |
| Grey-box / White-box pentest | Maximale dekking op autorisatie-, code- en configuratiefouten | Testaccounts, API-specs, architectuur | Nieuwe applicaties, portalen, jaarlijkse compliance-eis (beste prijs/kwaliteit) |
| Red Team-oefening | Toetsen van mens, proces, SOC-detectie en indamming | Alleen doelstelling (bijv. domein-admin) | Volwassen organisaties met actief SOC/MDR en basisbeveiliging op orde |
| Purple Team-sessie | Direct aanscherpen van SIEM-use-cases en EDR-preventie | Volledige samenwerking aanvallers + blauw team | Snel verbeteren van detectiedekking langs MITRE ATT&CK |

## Aanpak en sjabloon

Leg vóór de start altijd schriftelijk de Rules of Engagement (RoE) vast, ondertekend door een tekeningsbevoegde opdrachtgever. Zonder deze vrijwaring en heldere grenzen lopen zowel testers als de organisatie juridische en operationele risico's.

```text safe
Opdrachtformulier & Rules of Engagement (RoE) - Sjabloon
1. Doelstelling & Testvorm:
   - Type        : [Grey-box Pentest / Red Team / Purple Team]
   - Aanleiding  : [Livegang nieuw portaal / Jaarlijkse NIS2- of ISO-toets]

2. Scope (strikt afgebakend):
   - In scope    : [Exacte URL's, IP-ranges, API-endpoints, testrollen]
   - Out of scope: [Productie-DoS, social engineering medewerkers, externe SaaS-partijen
                    zonder voorafgaande toestemming van die leverancier]

3. Rules of Engagement (Spelregels):
   - Testvenster : [Bijv. ma-vr 08:30 - 17:30 op Acceptatieomgeving]
   - Test-IP's   : [Bron-IP's testers registreren voor herkenning / optionele whitelist]
   - Escalatie   : Direct bellen bij kritieke bevinding (RCE/datalek) of instabiliteit
   - Noodstop    : 24/7 contactpersoon opdrachtgever met mandaat om test te pauzeren
   - Databehandeling: Geen persoonsgegevens exfiltreren; bewijs met beperkte metadata

4. Oplevering & Opvolging:
   - Managementrapport (risico's in bedrijfstaal) + Technisch rapport (reproductiestappen)
   - Inclusief 1 formele hertest binnen 60 dagen na herstel van Kritieke/Hoge bevindingen
```

## Voorbeeld

Een Nederlandse mbo-instelling besteedt een jaarlijkse grey-box pentest aan voor haar studentenportaal en externe VPN/VDI-toegang. In de opdracht wordt bewust gekozen voor grey-box met twee testrollen (student en docent) om autorisatielekken tussen rollen grondig te testen.

```text output
Pentest-opdracht & Resultaat - MBO College Zuidwest
Testvorm   : Grey-box penetratietest (5 testdagen + 1 dag hertest)
In scope   : Studentenportaal (Acceptatie, representatief aan Productie),
             REST-API, externe VPN-gateway (Productie, geen DoS)
Testrollen : 1x Student-account, 1x Docent-account (aangeleverd door beheer)

Uitkomst & Opvolging:
- Kritiek (1): Student kon via gemanipuleerd API-verzoek cijferlijsten van
               andere studenten inzien (Broken Object Level Authorization).
- Hoog    (2): Ontbrekende rate-limiting op wachtwoordreset; verouderde VPN-plugin.
- Gemiddeld(3): Ontbrekende security headers en te ruime CORS-instelling.

Afhandeling:
- Kritieke bevinding op dag 2 direct telefonisch geëscaleerd conform RoE
- Binnen 10 werkdagen opgelost in sprint; hertest bevestigt volledig herstel
- Schone verklaring (Letter of Attestation) toegevoegd aan auditdossier
```

## Veelvoorkomende fouten

- **Een Red Team-oefening uitvoeren voordat de basisbeveiliging op orde is**: als patchmanagement en logging nog ontbreken, kost een dure Red Team-oefening veel geld voor voorspelbare basisbevindingen.
- **Testen zonder testaccounts (puur black-box) op een afgeschermde applicatie**: de tester besteedt dan dagen aan het inlogscherm en komt nooit toe aan de complexe applicatielogica achter de login.
- **Geen toestemming vragen aan hosting- of SaaS-leveranciers**: testen op gedeelde cloud- of leveranciersinfrastructuur zonder akkoord kan leiden tot contractbreuk of automatische IP-blokkades.
- **Geen hertest opnemen in de offerte**: zonder onafhankelijke verificatie blijft onduidelijk of een gerapporteerd lek daadwerkelijk en zonder nieuwe neveneffecten is opgelost.

## Controle achteraf

- Controleer of de ondertekende Rules of Engagement de exacte IP-ranges, domeinen, testtijden en een directe noodstop-escalatie bevatten.
- Verifieer of elke bevinding uit het pentestrapport als ticket met prioriteit, eigenaar en herstel-SLA is opgenomen in het reguliere ontwikkel- of beheerproces.
- Laat alle kritieke en hoge bevindingen aantoonbaar hertesten en bewaar zowel het volledige rapport als de opgeschoonde managementverklaring in het auditdossier.
- Bespreek met het SOC/beheerteam welke testactiviteiten wel en niet zijn gedetecteerd, zodat blinde vlekken in de monitoring direct worden verholpen.
