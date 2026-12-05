---
id: ontwerp-security-zones-mgmt-dmz-productie-ot
title: Securityzones ontwerpen (MGMT, DMZ, Productie en OT)
category: ontwerp
subcategory: Netwerk- en securityarchitectuur
description: Richtlijnen voor het scheiden van beheer-, DMZ-, productie- en OT-netwerken met strikte firewallzones en datastromen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Firewall, VLAN, Zero Trust, IEC 62443, Jump Host]
tags: [security zones, netwerksegmentatie, mgmt, dmz, productie, ot, ics, firewall matrix, jump host, bastion, purdue model, microsegmentatie]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, technische-risicoanalyse, ip-adresplan-sjabloon]
status: practice
errorcodes: []
source: NIST SP 800-82 Rev 3 Guide to OT Security | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik zone-gebaseerde netwerksegmentatie wanneer je een bedrijfsnetwerk ontwerpt of herstructureert met meerdere vertrouwensniveaus. Door beheer (`MGMT`), publieke diensten (`DMZ`), interne servers (`Productie`) en industriële systemen (`OT`) strikt van elkaar te scheiden, beperk je laterale beweging bij een incident en voorkom je dat beheerpoorten of kwetsbare apparatuur rechtstreeks vanaf internet of werkplekken bereikbaar zijn.

## Overzicht van securityzones

Elke zone krijgt een eigen VLAN, IP-subnet en firewallinterface met als standaardregel `deny all`. Alleen expliciet gedocumenteerde datastromen worden toegestaan.

| Zone | Voorbeeldsubnet | Doel en systemen | Toegestane inkomende bronnen | Kritieke beperking |
| :--- | :--- | :--- | :--- | :--- |
| `MGMT` | `10.20.99.0/24` | iLO, iDRAC, switch-beheer, Jump Host, SIEM | Alleen beheerders via VPN + MFA naar Bastion | Geen directe internettoegang |
| `DMZ` | `172.16.10.0/24` | Reverse proxy, mailrelay, externe webportal | Internet (`443/tcp`) en `MGMT` voor beheer | Nooit direct naar `Productie`-database of AD |
| `Productie` | `10.20.10.0/24` | Applicatieservers, databases, Active Directory | Werkplekken op specifieke poorten, proxy uit `DMZ` | Geen rechtstreekse SSH/RDP vanaf kantoor-VLAN |
| `OT` | `10.20.50.0/24` | PLC, SCADA, gebouwbeheer, camera-NVR | Alleen via OT-DMZ of gepolicyde jump host | Geen internettoegang en geen directe IT-route |

> [!VERIFIEER] Exacte firewallsyntaxis, zone-namen en licenties voor deep packet inspection (zoals OT-protocolinspectie voor Modbus of OPC-UA) verschillen per leverancier en firmwareversie (FortiGate, Palo Alto, pfSense, OPNsense).

## Firewallmatrix als ontwerpbasis

Leg vooraf een verkeersmatrix vast voordat je regels invoert. Elk regelnummer verwijst naar een gedocumenteerde RFC of applicatie-eigenaar.

```yaml safe
# Voorbeeld ontwerpmatrix in YAML voor review en versiebeheer
firewall_policy:
  default_action: deny_and_log
  rules:
    - id: FW-010
      source_zone: WAN
      dest_zone: DMZ
      dest_host: 172.16.10.10
      service: tcp/443
      comment: "HTTPS naar reverse proxy PRX-01"
    - id: FW-020
      source_zone: DMZ
      dest_zone: PRODUCTIE
      source_host: 172.16.10.10
      dest_host: 10.20.10.15
      service: tcp/8443
      comment: "Proxy naar interne web-API APP-01"
    - id: FW-030
      source_zone: MGMT
      dest_zone: PRODUCTIE
      source_host: 10.20.99.5
      dest_host: 10.20.10.0/24
      service: [tcp/22, tcp/3389, tcp/5986]
      comment: "Alleen vanaf Jump Host JMP-01 met MFA"
    - id: FW-040
      source_zone: OT_DMZ
      dest_zone: OT
      source_host: 10.20.49.10
      dest_host: 10.20.50.20
      service: tcp/4840
      comment: "Historian-collectie via OPC-UA (read-only)"
```

## Voorbeeld

Een beheerder valideert vanaf een werkplek in het kantoornetwerk (`10.20.20.45`) en vanaf de Jump Host (`JMP-01`, `10.20.99.5`) of de zonegrenzen naar `SRV-01.contoso.local` (`10.20.10.5`) en een OT-controller (`10.20.50.20`) kloppen.

```text output
[Test 1 - Kantoor-VLAN 10.20.20.45 -> SRV-01 (10.20.10.5:3389)]
TcpTestSucceeded : False
Firewall log     : action=deny rule=DEFAULT-DENY src=10.20.20.45 dst=10.20.10.5 dport=3389

[Test 2 - Jump Host JMP-01 10.20.99.5 -> SRV-01 (10.20.10.5:3389)]
TcpTestSucceeded : True
Firewall log     : action=allow rule=FW-030 src=10.20.99.5 dst=10.20.10.5 dport=3389

[Test 3 - DMZ PRX-01 172.16.10.10 -> OT PLC-01 (10.20.50.20:502)]
TcpTestSucceeded : False
Firewall log     : action=deny rule=DEFAULT-DENY src=172.16.10.10 dst=10.20.50.20 dport=502
```

## Veelvoorkomende fouten

- **Dual-homed servers plaatsen**: een server met zowel een NIC in `DMZ` als in `Productie` omzeilt de firewall volledig en doorbreekt de segmentatie.
- **MGMT-verkeer toestaan vanaf het gewone kantoor-VLAN**: bij een besmette gebruikerslaptop krijgt een aanvaller direct toegang tot hypervisors, switches en iDRAC/iLO.
- **Impliciete allow-regels tussen interne VLANs**: een L3-switch laten routeren tussen `Productie` en `OT` zonder stateful firewall ertussen maakt de scheiding puur cosmetisch.
- **Vergeten van logging op de default-deny regel**: zonder logs op geweigerd verkeer mis je verkenningspogingen en wordt foutzoeken bij nieuwe applicaties tijdrovend.

## Controle achteraf

Test zowel positieve (toegestane) als negatieve (geblokkeerde) verbindingen en controleer of de firewall-hitcounters overeenkomen met het ontwerp.

```powershell safe
# Controleer vanaf een kantoorclient (moet False zijn) en vanaf JMP-01 (moet True zijn)
Test-NetConnection -ComputerName 10.20.10.5 -Port 3389 -InformationLevel Detailed
Test-NetConnection -ComputerName 10.20.50.20 -Port 502 -InformationLevel Detailed
```
---
id: ontwerp-monitoring-synthetische-checks-end-to-end
title: Synthetische monitoring en end-to-end checks ontwerpen
category: ontwerp
subcategory: Monitoring en observability
description: Ontwerp van synthetische transacties en externe probes om beschikbaarheid en ketenprestaties vanuit gebruikersperspectief te bewaken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Prometheus Blackbox Exporter, Playwright, Zabbix, HTTP/TLS, DNS]
tags: [synthetische monitoring, synthetic checks, end-to-end, e2e, probes, blackbox monitoring, slo, alerting, beschikbaarheid, uptime, canary, transacties]
wp: [B1-K1-W2, B1-K2-W2, P2-K2-W1]
related: [monitoring-alerting-ontwerp, high-availability-beschikbaarheid-sla-rekenen, ontwerp-beheercontract-sla-kpi-rapportagestructuur, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: Google SRE Workbook - Monitoring and Alerting | https://sre.google/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik synthetische end-to-end checks wanneer standaard servermonitoring (CPU, RAM, schijf) niet genoeg zekerheid biedt dat een dienst echt werkt voor eindgebruikers. Een server kan groen staan terwijl een verlopen TLS-certificaat, een kapotte reverse proxy of een falende SSO-login de volledige keten onbruikbaar maakt.

## Lagen van synthetische checks

Kies per kritieke gebruikersreis het lichtste checktype dat echte storingen betrouwbaar detecteert, zonder overmatige belasting of valse meldingen.

| Checktype | Meet wat | Interval | Typische drempelwaarde | Geschikt voor |
| :--- | :--- | :--- | :--- | :--- |
| DNS + TCP/TLS probe | Naamresolutie, poort open, certificaatgeldigheid | Elke 60 sec | Certificaat minstens 14 dagen geldig | Externe portalen, mail, VPN-gateways |
| HTTP(S) content check | Statuscode `200`, responstijd en verwachte tekst | Elke 60 sec | Responstijd onder `1500 ms` | Webportalen, REST API health-endpoints |
| Multi-step API transactie | Token ophalen, record lezen, schrijf/opruim-test | Elke 5 min | Volledige keten onder `4000 ms` | Koppelingen, ERP-API, bestelketens |
| Browser-transactie (E2E) | Inloggen, pagina renderen, kernactie voltooien | Elke 5-15 min | Slagingspercentage 99,5 procent | Klantportalen met SSO en JavaScript-UI |

> [!VERIFIEER] Exacte configuratiesleutels voor modules en timeouts verschillen per versie van Prometheus Blackbox Exporter, Zabbix Web Scenarios of Grafana Synthetic Monitoring.

## Ontwerpprincipes en voorbeeldconfiguratie

Meet vanuit meerdere locaties (intern vanaf de monitoringserver en extern vanaf een onafhankelijke probe) en gebruik altijd een speciaal testaccount met minimale rechten (`svc-synth-readonly`).

```yaml change
# Voorbeeld blackbox.yml voor HTTP-contentcheck met TLS-controle
modules:
  http_portal_contoso:
    prober: http
    timeout: 10s
    http:
      method: GET
      valid_status_codes: [200]
      fail_if_not_ssl: true
      fail_if_body_not_matches_regexp:
        - "Status: Operationeel"
      preferred_ip_protocol: "ip4"
```

Combineer de probe met een alerteringsregel die pas afgaat na meerdere opeenvolgende fouten (bijvoorbeeld 2 uit 3 metingen) om korte netwerkhikjes uit te filteren.

```yaml safe
# Voorbeeld Prometheus alert-regel voor end-to-end ketenbewaking
groups:
  - name: synthetic-e2e
    rules:
      - alert: KlantportalEndToEndFout
        expr: probe_success{job="blackbox-http", instance="https://portal.contoso.local/health"} == 0
        for: 3m
        labels:
          severity: critical
          runbook: SOP-PORTAL-01
        annotations:
          summary: "Synthetische check op portal.contoso.local faalt al 3 minuten"
```

## Voorbeeld

De monitoringserver `MON-01` (`10.20.10.25`) draait een synthetische ketencheck tegen `portal.contoso.local` en rapporteert een verbroken backendkoppeling terwijl de webserver zelf nog reageert op ping.

```text output
[2026-12-02 10:15:00] PROBE=MON-01 TARGET=https://portal.contoso.local/health
  step_1_dns_resolve     : OK   (12 ms -> 172.16.10.10)
  step_2_tls_handshake   : OK   (28 ms, cert expires in 42 days)
  step_3_http_get        : FAIL (HTTP 503 Service Unavailable, 2041 ms)
  step_4_body_match      : FAIL (expected "Status: Operationeel", got "DB_POOL_TIMEOUT")
ALERT STATE : FIRING (3/3 consecutive failures) -> Ticket INC-4821 aangemaakt
```

## Veelvoorkomende fouten

- **Alleen checken op HTTP 200 zonder inhoudscontrole**: een foutpagina met HTTP 200 ("Onderhoud" of PHP-fout) blijft onopgemerkt als je geen verwachte tekst controleert.
- **Testdata in productie achterlaten**: een schrijvende check zonder opschoonstap of aparte testtenant vervuilt rapportages en facturatie.
- **Alleen intern meten**: een check vanaf hetzelfde subnet als de server mist DNS-, firewall- en reverse-proxy-storingen voor externe gebruikers.
- **Te korte timeouts zonder retry-venster**: directe alertering bij een eenmalige packet drop veroorzaakt alert fatigue bij de servicedesk.

## Controle achteraf

Simuleer een fout (bijvoorbeeld door tijdelijk een niet-bestaand pad of een foutief trefwoord te testen op een acceptatie-URL) en verifieer dat de probe faalt en het juiste alert- en escalatiekanaal triggert.

```bash safe
# Handmatige directe aanroep naar de Blackbox Exporter om de probe-uitvoer te controleren
curl -s "http://10.20.10.25:9115/probe?target=https://portal.contoso.local/health&module=http_portal_contoso" | grep -E "^probe_(success|http_status_code|ssl_earliest_cert_expiry|duration_seconds)"
```
---
id: ontwerp-hersteldoelen-rto-rpo-kostenafweging
title: Hersteldoelen bepalen (RTO, RPO en kostenafweging)
category: ontwerp
subcategory: Continuiteit en herstel
description: Methode om RTO en RPO per applicatielaag vast te stellen en de juiste backup- of DR-architectuur af te wegen tegen de kosten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Backup, Replicatie, Disaster Recovery, BIA, Failover]
tags: [rto, rpo, disaster recovery, continuiteit, bia, bedrijfsimpactanalyse, kostenafweging, backup, replicatie, active-active, warm standby, hersteldoelen]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [disaster-recovery-plan-bcp-sjabloon, backup-herstelprocedure, high-availability-beschikbaarheid-sla-rekenen, technische-risicoanalyse]
status: general
errorcodes: []
source: ISO 22301 Business Continuity Management & NIST SP 800-34 | https://csrc.nist.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze afweging tijdens een ontwerp- of offertetraject om realistische hersteldoelen met de opdrachtgever af te spreken. Bedrijfseigenaren vragen vaak om "nul dataverlies en direct weer online", maar die eis vertaalt zich in forse licentie-, netwerk- en beheerkosten. Door per systeem de schade van uitval af te zetten tegen de architectuurkosten, maak je een verdedigbare keuze.

## Definities en architectuurklassen

- **RPO (Recovery Point Objective)**: het maximaal aanvaardbare dataverlies uitgedrukt in tijd (hoe oud mag de laatste herstelbare kopie zijn).
- **RTO (Recovery Time Objective)**: de maximaal aanvaardbare hersteltijd vanaf het moment van uitval tot de dienst weer bruikbaar is.

| Klasse | Richtwaarde RPO | Richtwaarde RTO | Typische techniek | Relatieve kosten | Voorbeeldtoepassing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Tier 4 (Backup & Restore) | 24 uur | 1 tot 3 werkdagen | Dagelijkse off-site backup (3-2-1-1-0) | Laag (`1x`) | Archief, testomgeving, intranet |
| Tier 3 (Pilot Light) | 1 tot 4 uur | 4 tot 8 uur | Geautomatiseerde VM-replicatie, DB warm, app uit | Gemiddeld (`2x-3x`) | Interne ERP, fileserver, ticketsysteem |
| Tier 2 (Warm Standby) | 5 tot 15 min | 30 tot 60 min | Continue log-shipping/replicatie, opgeschaalde standby | Hoog (`4x-6x`) | Klantportal, webshop, maatwerk-API |
| Tier 1 (Active-Active) | 0 sec (synchroon) | Minuten of automatisch | Synchrone opslag/DB-replicatie over 2 locaties | Zeer hoog (`8x+`) | Betalingsverkeer, meldkamer, ziekenhuis-EPD |

> [!VERIFIEER] Exacte licentiekosten voor passieve versus actieve failover-nodes verschillen sterk per leverancier (zoals Microsoft SQL Server Software Assurance, VMware/Hyper-V of cloud-DR-diensten); controleer altijd de actuele licentievoorwaarden.

## Rekenmodel voor de businesscase

Vergelijk de jaarlijkse kosten van een hogere DR-klasse met de verwachte uitvalschade per uur (stilstaande medewerkers, gemiste omzet, boetes).

```text safe
# Beslisformule kostenafweging per applicatie
Uitvalkosten_per_uur = (Aantal_medewerkers * Uurtarief * Productiviteitsverlies) + Omzetderving_per_uur
Maximale_schade_per_incident = Uitvalkosten_per_uur * Verwachte_RTO_uren
Dataverlies_herstelkosten = Herinvoer_uren * Uurtarief * (RPO_uren / 24)

# Vuistregel voor advies:
# Kies de laagste architectuurklasse waarbij (RTO <= geëiste_RTO) en (RPO <= geëiste_RPO)
# en waarvoor de jaarlijkse meerprijs lager blijft dan de verwachte jaarlijkse risicoschade.
```

## Voorbeeld

Voor `ERP-01.contoso.local` (`10.20.10.20`) gebruikt een magazijnteam van 25 medewerkers de applicatie tegen een uurtarief van 45 euro en 80 procent stilstand bij uitval. De klant vergelijkt Tier 4 (backup) met Tier 3 (VM-replicatie).

```text output
Systeem              : ERP-01.contoso.local (10.20.10.20)
Uitvalkosten per uur : 25 * 45 * 0,80 = EUR 900 / uur

Optie A - Tier 4 (Dagelijkse backup, RTO 16 uur, RPO 24 uur)
  Jaarlijkse meerkosten : EUR 1.800
  Schade bij 1 incident : 16 * 900 = EUR 14.400 + herinvoer 1 dag orders

Optie B - Tier 3 (Hyper-V/Veeam replicatie, RTO 2 uur, RPO 15 min)
  Jaarlijkse meerkosten : EUR 5.400
  Schade bij 1 incident : 2 * 900 = EUR 1.800 + minimaal dataverlies

Advies : Kies Optie B (Tier 3). Extra jaarkosten (EUR 3.600) zijn ruim lager
         dan het schadeverschil bij een enkel ernstig incident (EUR 12.600).
```

## Veelvoorkomende fouten

- **RTO verwarren met alleen de terugzettijd van data**: detectie, besluitvorming, DNS-aanpassing, applicatievalidatie en gebruikerscontrole horen allemaal bij de echte RTO.
- **Één RTO/RPO afspreken voor het hele bedrijf**: een archiefserver op Tier 1 zetten verspilt budget dat beter naar de kernapplicatie kan gaan.
- **Afhankelijkheden vergeten**: een ERP-server binnen 30 minuten herstellen helpt niets als Active Directory, DNS of de firewall pas na 4 uur weer draaien.
- **Geen hersteltest inplannen**: een berekende RTO op papier is waardeloos totdat een getimede restore-oefening de doorlooptijd in de praktijk bewijst.

## Controle achteraf

Documenteer de afgesproken waarden per systeem in het DR-plan, laat de bedrijfseigenaar formeel tekenen voor de gekozen klasse en verifieer periodiek de daadwerkelijke hersteltijd via een hersteltest.

```powershell safe
# Controleer de laatste geslaagde restore- of replicatietijd als bewijs voor RPO-naleving (Hyper-V voorbeeld)
Get-VMReplication | Select-Object VMName, State, Health, LastReplicationTime, FrequencySec | Format-Table -AutoSize
```
---
id: ontwerp-migratie-big-bang-vs-gefaseerd-risicos
title: Migratiestrategie kiezen (Big Bang versus gefaseerd)
category: ontwerp
subcategory: Migratie en implementatie
description: Afwegingskader tussen een big-bang-migratie en een gefaseerde migratie op basis van risico, downtime, complexiteit en terugvalopties.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Migratieplanning, Co-existentie, Cutover, Rollback, Change Management]
tags: [migratie, big bang, gefaseerde migratie, cutover, rollback, co-existentie, risicoanalyse, downtime, pilotgroep, transitie, implementatieplan, rfc]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W2]
related: [migratieplan-opstellen, wijzigingsbeheer-rfc-sjabloon, technische-risicoanalyse, otap-straat-ontwikkel-test-acceptatie-productie]
status: practice
errorcodes: []
source: ITIL 4 Change Enablement & Release Management | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit beslismodel wanneer je een vervanging of verhuizing van infrastructuur, e-mail, identiteiten of bedrijfsapplicaties ontwerpt. De keuze tussen een eenmalige omschakeling (`Big Bang`) en een stapsgewijze overgang (`Gefaseerd`) bepaalt direct het risicoprofiel, de benodigde onderhoudsvensters, de kosten van tijdelijke co-existentie en hoe eenvoudig je kunt terugvallen bij problemen.

## Vergelijking van migratiestrategieën

Weeg technische afhankelijkheden, maximale downtime en ondersteuningscapaciteit van de servicedesk tegen elkaar af.

| Criterium | Big Bang (eenmalige cutover) | Gefaseerd (golven / pilotgroepen) | Parallel (tijdelijk dubbel draaien) |
| :--- | :--- | :--- | :--- |
| Downtime | Geconcentreerd in één weekend of nacht | Kort per afdeling of service | Minimaal tot geen voor eindgebruikers |
| Co-existentie nodig | Nee (oude omgeving gaat uit) | Ja (routing, mailflow, identiteit delen) | Ja (dubbele data-synchronisatie nodig) |
| Impact bij fout | Hoog (hele organisatie geraakt) | Beperkt tot actieve golf (bijv. 10 procent) | Laag (terugschakelen naar oud systeem) |
| Rollback-complexiteit | Moeilijk na ingebruikname door nieuwe data | Beheersbaar per golf met duidelijke go/no-go | Eenvoudig zolang synchronisatie actief is |
| Doorlooptijd project | Kort | Langer door meerdere migratierondes | Langst en hoogste tijdelijke licentiekosten |

> [!VERIFIEER] Bij cloud- en mailmigraties (zoals Exchange Hybrid of Entra ID) gelden specifieke versielimieten voor co-existentie en maximale batchgroottes per tenant; controleer deze vooraf in de documentatie van de leverancier.

## Risicomatrix en beslismomenten (Go/No-Go)

Neem in elk migratieontwerp harde stopcriteria (`Point of No Return`) en een geteste terugvalprocedure op.

```text safe
# Beslisregels voor strategie-keuze
1. Kies BIG BANG alleen als:
   - Systeem strak gekoppeld is en co-existentie technisch onmogelijk of te duur is.
   - Een voldoende lang onderhoudsvenster beschikbaar is (incl. minimaal 30% buffer voor rollback).
   - De volledige cutover vooraf integraal is geoefend op een testkopie.

2. Kies GEFASEERD (Pilot -> Golf 1 -> Golf 2 -> Rest) als:
   - Gebruikers of afdelingen onafhankelijk overgezet kunnen worden (werkplekken, mailboxen, vestigingen).
   - Servicedeskcapaciteit beperkt is en nazorg gespreid moet worden.
   - Lessen uit de pilotgroep de risico's voor de vervolggolven direct verkleinen.
```

## Voorbeeld

Een organisatie met 180 medewerkers op `contoso.local` verhuist de file- en printomgeving van `FS-OLD-01` (`10.20.10.11`) naar `FS-NEW-01` (`10.20.10.12`). Gekozen wordt voor een gefaseerde aanpak per afdeling via DFS-Namespaces met wekelijkse go/no-go momenten.

```text output
Migratieplan : Fileserver DFS-transitie contoso.local
Strategie    : Gefaseerd (3 golven + IT-pilot)

Golf 0 (Pilot IT, 12 gebruikers)     : 2026-12-05 -> Status: GESLAAGD (1 GPO-rechtenfout verholpen)
Golf 1 (Administratie, 45 gebr.)     : 2026-12-12 -> Go/No-Go: GO | Downtime: 14 min
Golf 2 (Logistiek & Verkoop, 123 g.) : 2026-12-19 -> Gepland | Point of No Return: 20:00

Rollback-criterium: Indien meer dan 5 procent van de afdelingsmappen na cutover
onleesbaar is om 19:30, wordt het DFS-doel direct teruggezet naar \\FS-OLD-01\Shares.
```

## Veelvoorkomende fouten

- **Big Bang kiezen zonder volledige generale repetitie**: pas tijdens het productieweekend ontdekken dat de datakopie 14 uur duurt in plaats van 3 uur leidt tot een mislukte maandagochtend.
- **Co-existentie onderschatten bij gefaseerd werken**: gedeelde agenda's, rechten op netwerkschijven of SSO-sessies breken als de koppeling tussen oud en nieuw niet vooraf is ontworpen.
- **Geen helder Point of No Return vastleggen**: zodra gebruikers mutaties in het nieuwe systeem hebben gedaan, leidt een te late rollback tot split-brain dataverlies.
- **De pilotgroep laten bestaan uit alleen IT-beheerders**: beheerders hebben vaak hogere rechten en missen fouten die gewone gebruikers in dagelijkse applicaties tegenkomen.

## Controle achteraf

Evalueer na elke migratiegolf de openstaande incidenten, responstijden en synchronisatiestatus voordat je groen licht geeft voor de volgende golf of het uitfaseren van het oude systeem.

```powershell safe
# Voorbeeld controle na een fileserver-migratiegolf: check DFS-doelstatus en open sessies op oude server
Get-DfsnFolderTarget -Path "\\contoso.local\Data\Administratie" | Select-Object Path, TargetPath, State
Get-SmbSession -CimSession FS-OLD-01 | Select-Object ClientComputerName, ClientUserName, NumOpens
```
---
id: ontwerp-beheercontract-sla-kpi-rapportagestructuur
title: Beheercontract ontwerpen (SLA, KPI en rapportagestructuur)
category: ontwerp
subcategory: Servicemanagement en SLA
description: Praktische blauwdruk voor een IT-beheercontract met meetbare SLA-normen, KPI-definities, prioriteitenmatrix en periodieke rapportage.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL 4, SLA, KPI, ITSM, Servicemanagement]
tags: [beheercontract, sla, slo, kpi, rapportage, servicemanagement, itil, prioriteitenmatrix, responstijd, oplostijd, escalatie, governance]
wp: [B1-K1-W1, B1-K2-W1, P2-K2-W2]
related: [high-availability-beschikbaarheid-sla-rekenen, requirements-verzamelen, ontwerp-monitoring-synthetische-checks-end-to-end, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: ITIL 4 Service Level Management Practice | https://www.axelos.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit sjabloon wanneer je na een oplevering of migratie het doorlopend beheer inricht, intern (OLA) of met een externe klant (SLA). Een goed beheercontract voorkomt discussies achteraf door ondubbelzinnig vast te leggen welke diensten onder de scope vallen, hoe snel storingen worden opgepakt en hoe de prestaties maandelijks worden aangetoond.

## Prioriteitenmatrix en SLA-normen

Koppel elke prioriteit aan objectieve criteria (impact en urgentie) zodat de servicedesk en klant dezelfde classificatie hanteren.

| Prioriteit | Omschrijving (impact x urgentie) | Responstijd | Oplostijd (streefwaarde) | Servicevenster |
| :--- | :--- | :--- | :--- | :--- |
| `P1 Kritiek` | Kernproces ligt stil, hele organisatie of klantportal onbereikbaar | 15 minuten | 4 uur (of workaround) | 24x7 |
| `P2 Hoog` | Afdeling geblokkeerd of kritieke functie verstoord zonder workaround | 30 minuten | 8 werkuren | Ma-Vr 08:00-18:00 |
| `P3 Normaal` | Individuele gebruiker gehinderd, tijdelijke workaround aanwezig | 4 werkuren | 2 werkdagen | Ma-Vr 08:00-18:00 |
| `P4 Laag` | Standaard wijzigingsverzoek, informatievraag of kleine verstoring | 1 werkdag | 5 werkdagen | Ma-Vr 08:00-18:00 |

> [!VERIFIEER] Contractuele boeteclausules (`service credits`), uitsluitingen voor overmacht en verwerkersafspraken (AVG) moeten per organisatie juridisch worden getoetst door inkoop of legal voordat het contract wordt ondertekend.

## Sjabloon voor KPI-set en maandrapportage

Meet niet meer dan 6 tot 8 heldere KPI's die direct uit het ITSM- en monitoringsysteem komen zonder handmatig knip- en plakwerk.

```yaml safe
# Sjabloon contractdefinitie en rapportagestructuur
beheercontract:
  klant: Contoso B.V.
  omgeving: Productie-infrastructuur (contoso.local)
  rapportagefrequentie: Maandelijks (uiterlijk 5e werkdag)
  overleg: Service Review Meeting (1x per maand)
  kpis:
    - code: KPI-01
      naam: Beschikbaarheid kernsystemen
      norm: ">= 99.8% binnen servicevenster (excl. gepland onderhoud)"
      bron: Monitoringplatform (synthetische checks)
    - code: KPI-02
      naam: Responstijd P1 en P2 binnen norm
      norm: ">= 95% van tickets binnen SLA-responstijd"
      bron: ITSM-registratie
    - code: KPI-03
      naam: First Time Fix Rate (FTFR)
      norm: ">= 75% opgelost door 1e lijn zonder escalatie"
      bron: ITSM-registratie
    - code: KPI-04
      naam: Patch-compliance kritieke updates
      norm: ">= 98% gepatcht binnen 14 dagen na release"
      bron: Patchmanagementrapportage
    - code: KPI-05
      naam: Backup-slagingspercentage
      norm: ">= 99% succesvol en 1 kwartaal-restoretest geslaagd"
      bron: Backupserver
```

## Voorbeeld

Maandelijkse samenvatting uit de Service Review voor `contoso.local` over november 2026, gepresenteerd aan de IT-manager met concrete verbeteracties.

```text output
=== MAANDRAPPORTAGE IT-BEHEER - CONTOSO.LOCAL (2026-11) ===
KPI-01 Beschikbaarheid (norm 99,8%)  : 99,92% [GROEN]  (34 min ongeplande uitval op SRV-01)
KPI-02 Responstijd P1/P2 (norm 95%)  : 91,7%  [ROOD]   (11 van 12 binnen norm; 1x P2 te laat)
KPI-03 First Time Fix (norm 75%)     : 79,4%  [GROEN]
KPI-04 Patch-compliance (norm 98%)   : 98,6%  [GROEN]  (138 van 140 systemen actueel)
KPI-05 Backup-succes (norm 99%)      : 99,5%  [GROEN]  (Q4 restoretest op DB-01 geslaagd)

Oorzaak afwijking KPI-02 : P2-ticket INC-4709 op 18-11 bleef 42 min in verkeerde wachtrij.
Verbeteractie (ACT-19)   : Automatische routeringsregel voor SQL-alerts aangepast; eigenaar: Beheerteam.
```

## Veelvoorkomende fouten

- **Alleen inspanningsverplichtingen zonder meetbron opnemen**: afspreken dat "storingen snel worden opgelost" zonder klokregels (wanneer stopt de SLA-klok bij wachten op klant) leidt tot conflict.
- **Te veel KPI's rapporteren (watermeloen-effect)**: 25 groene deelmetingen kunnen verbloemen dat de eindgebruiker structureel last heeft van een trage applicatie.
- **Gepland onderhoud en uitsluitingen niet definiëren**: zonder duidelijke afspraken over onderhoudsvensters telt noodzakelijk patchen als SLA-schending.
- **Rapportage sturen zonder verbeteracties**: een maandrapport zonder trendanalyse, oorzaken van rode KPI's en eigenaar per actiepunt voegt geen sturing toe.

## Controle achteraf

Controleer vóór ingang van het contract of elke KPI automatisch uit de bronnen te extraheren is en doe een nulmeting over één proefmaand om de drempelwaarden te kalibreren.

```powershell safe
# Voorbeeld controle uit een geëxporteerd ITSM-CSV-rapport: bereken percentage P1/P2 binnen responstijd
$tickets = Import-Csv -Path "C:\Reports\itsm-2026-11.csv" | Where-Object { $_.Priority -in @("P1","P2") }
$binnenNorm = ($tickets | Where-Object { $_.ResponseMet -eq "True" }).Count
[math]::Round(($binnenNorm / [math]::Max($tickets.Count, 1)) * 100, 1)
```
